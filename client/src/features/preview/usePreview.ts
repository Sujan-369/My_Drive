import { useQuery } from '@tanstack/react-query';
import { filesApi } from '../files/filesApi';
import { previewApi } from './previewApi';

export function useFileDetail(fileId: string) {
  return useQuery({ queryKey: ['files', fileId, 'detail'], queryFn: () => previewApi.getDetail(fileId) });
}

export function useFileShares(fileId: string, enabled = true) {
  return useQuery({ queryKey: ['files', fileId, 'shares'], queryFn: () => previewApi.getShares(fileId), enabled });
}

/** The signed URL is valid for at least an hour, so it can be reused while previewing. */
export function useFileUrl(fileId: string, enabled = true) {
  return useQuery({
    queryKey: ['files', fileId, 'url'],
    queryFn: () => filesApi.getUrl(fileId),
    enabled,
    staleTime: 20 * 60_000,
  });
}