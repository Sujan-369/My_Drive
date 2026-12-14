import { useState } from 'react';
import { Folder, RotateCcw, Trash2, TriangleAlert } from 'lucide-react';
import { useFolderTrash, useRestoreFolder, usePermanentDeleteFolder } from '../folders/useFolders';
import { useFileTrash, useRestoreFile, usePermanentDeleteFile } from '../files/useFiles';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { EmptyState } from '@/components/EmptyState';
import { FileTypeIcon } from '@/components/FileTypeIcon';
import { ListCard, ListRow } from '@/components/ListCard';
import { PageHeader } from '@/components/PageHeader';
import { ListSkeleton } from '@/components/skeletons';

interface PendingDelete {
  id: string;
  name: string;
  type: 'folder' | 'file';
}

export function TrashScreen() {
  const { data: folders, isLoading: foldersLoading } = useFolderTrash();
  const { data: files, isLoading: filesLoading } = useFileTrash();
  const restoreFolder = useRestoreFolder();
  const restoreFile = useRestoreFile();
  const permanentDeleteFolder = usePermanentDeleteFolder();
  const permanentDeleteFile = usePermanentDeleteFile();
  const [pending, setPending] = useState<PendingDelete | null>(null);
  const hasContent = (folders?.length ?? 0) > 0 || (files?.length ?? 0) > 0;

  const confirmDelete = () => {
    if (!pending) return;
    if (pending.type === 'folder') permanentDeleteFolder.mutate(pending.id);
    else permanentDeleteFile.mutate(pending.id);
    setPending(null);
  };

  const actions = (restore: () => void, remove: () => void) => (
    <>
      <Button variant="ghost" size="icon" onClick={restore} title="Restore" aria-label="Restore"><RotateCcw className="size-4" /></Button>
      <Button variant="ghost" size="icon" onClick={remove} title="Delete forever" aria-label="Delete forever"><Trash2 className="size-4 text-destructive" /></Button>
    </>
  );

  return (
    <div>
      <PageHeader title="Trash" description="Items in Trash are automatically deleted forever after 30 days." />
      {foldersLoading || filesLoading ? (
        <ListSkeleton />
      ) : !hasContent ? (
        <div className="py-4">
          <EmptyState variant="trash" title="Trash is empty" description="Deleted files and folders stay here for 30 days." />
        </div>
      ) : (
        <ListCard>
          {folders?.map((folder) => (
            <ListRow
              key={folder.id}
              icon={<Folder className="size-5 text-muted-foreground" />}
              name={folder.name}
              trailing={actions(() => restoreFolder.mutate(folder.id), () => setPending({ id: folder.id, name: folder.name, type: 'folder' }))}
            />
          ))}
          {files?.map((file) => (
            <ListRow
              key={file.id}
              icon={<FileTypeIcon name={file.name} className="size-5" />}
              name={file.name}
              trailing={actions(() => restoreFile.mutate(file.id), () => setPending({ id: file.id, name: file.name, type: 'file' }))}
            />
          ))}
        </ListCard>
      )}

      <Dialog open={pending !== null} onOpenChange={(open) => !open && setPending(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <TriangleAlert className="size-5 text-destructive" />
              Delete item permanently?
            </DialogTitle>
          </DialogHeader>
          <p className="break-all text-sm text-muted-foreground">
            Permanently delete <span className="font-medium text-foreground">{pending?.name}</span>? This action cannot be undone.
          </p>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setPending(null)}>Cancel</Button>
            <Button variant="destructive" onClick={confirmDelete}>Delete forever</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}