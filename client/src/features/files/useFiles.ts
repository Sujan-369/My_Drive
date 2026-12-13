import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { filesApi } from './filesApi';
import type { FileResponse } from './filesApi';
import { useState } from 'react';
import { checkUpload } from './uploadPolicy';
import { toast } from 'sonner';

export function useFiles(folderId: string | null) {
  return useQuery({
    queryKey: ['files', folderId],
    queryFn: () => filesApi.getByFolder(folderId),
  });
}

export function useFileTrash() {
  return useQuery({ queryKey: ['files', 'trash'], queryFn: filesApi.getTrash });
}

export function useFileStarred() {
  return useQuery({ queryKey: ['files', 'starred'], queryFn: filesApi.getStarred });
}

export function useUploadFile(folderId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (file: File) => {
      const problem = await checkUpload(queryClient, file);
      if (problem) throw new Error(problem);
      return filesApi.upload(file, folderId);
    },
    meta: { inlineError: true },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['files'] });
      queryClient.invalidateQueries({ queryKey: ['organization'] });
      queryClient.invalidateQueries({ queryKey: ['activity'] });
    },
  });
}

/** Uploads several files one after another and reports every failure, not just the last. */
export function useUploadFiles(folderId: string | null) {
  const upload = useUploadFile(folderId);
  const [errors, setErrors] = useState<string[]>([]);
  const [isPending, setIsPending] = useState(false);

  const uploadAll = async (files: File[]) => {
    setErrors([]);
    setIsPending(true);
    const failures: string[] = [];
    for (const file of files) {
      try {
        await upload.mutateAsync(file);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Upload failed.';
        failures.push(message.includes(file.name) ? message : `${file.name}: ${message}`);
      }
    }
    setErrors(failures);
    setIsPending(false);
    const uploaded = files.length - failures.length;
    if (uploaded > 0) toast.success(uploaded === 1 ? 'File uploaded' : `${uploaded} files uploaded`);
  };

  return { uploadAll, isPending, errors, clearErrors: () => setErrors([]) };
}

export function useDeleteFile(folderId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => filesApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['files', folderId] });
      queryClient.invalidateQueries({ queryKey: ['files', 'trash'] });
    },
  });
}

export function useRenameFile(fileId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) => filesApi.rename(id, name),
    meta: { inlineError: true, successMessage: 'Renamed' }, 
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['files', fileId] }),
  });
}

export function useMoveFile(fileId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, newFolderId }: { id: string; newFolderId: string | null }) => filesApi.move(id, newFolderId),
    meta: { successMessage: 'Moved' },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['files', fileId] }),
  });
}

export function useRestoreFile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => filesApi.restore(id),
    meta: { successMessage: 'Restored' },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['files'] }),
  });
}

export function usePermanentDeleteFile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => filesApi.deletePermanent(id),
    meta: { successMessage: 'Deleted forever' },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['files', 'trash'] });
      queryClient.invalidateQueries({ queryKey: ['organization'] });
    },
  });
}

export function useToggleStarFile(parentFileId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, starred }: { id: string; starred: boolean }) => (starred ? filesApi.unstar(id) : filesApi.star(id)),
    onMutate: async ({ id, starred }) => {
      await queryClient.cancelQueries({ queryKey: ['files', parentFileId] });
      const previous = queryClient.getQueryData<FileResponse[]>(['files', parentFileId]);
      queryClient.setQueryData<FileResponse[]>(['files', parentFileId], (old) =>
        old?.map((f) => (f.id === id ? { ...f, isStarred: !starred } : f))
      );
      return { previous };
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(['files', parentFileId], context.previous);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['files', parentFileId] });
      queryClient.invalidateQueries({ queryKey: ['files', 'starred'] });
    },
  });
}

export function useRecentFiles(take = 10) {
  return useQuery({ queryKey: ['files', 'recent', take], queryFn: () => filesApi.getRecent(take) });
}