import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Folder, RotateCcw, Trash2, TriangleAlert } from 'lucide-react';
import { useFolderTrash, useRestoreFolder, usePermanentDeleteFolder } from '../folders/useFolders';
import { foldersApi } from '../folders/foldersApi';
import { useFileTrash, useRestoreFile, usePermanentDeleteFile } from '../files/useFiles';
import { filesApi } from '../files/filesApi';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { EmptyState } from '@/components/EmptyState';
import { FileTypeIcon } from '@/components/FileTypeIcon';
import { ListCard, ListRow } from '@/components/ListCard';
import { PageHeader } from '@/components/PageHeader';
import { ListSkeleton } from '@/components/skeletons';
import { ApiError } from '@/lib/apiClient';

type Pending = { kind: 'one'; id: string; name: string; type: 'folder' | 'file' } | { kind: 'all' };

const RETENTION_DAYS = 30;

function daysLeft(deletedAt: string | null): string | null {
  if (!deletedAt) return null;
  const elapsed = Math.floor((Date.now() - new Date(deletedAt).getTime()) / 86_400_000);
  const left = Math.max(0, RETENTION_DAYS - elapsed);
  return left === 1 ? '1 day left' : `${left} days left`;
}

export function TrashScreen() {
  const queryClient = useQueryClient();
  const { data: folders, isLoading: foldersLoading } = useFolderTrash();
  const { data: files, isLoading: filesLoading } = useFileTrash();
  const restoreFolder = useRestoreFolder();
  const restoreFile = useRestoreFile();
  const permanentDeleteFolder = usePermanentDeleteFolder();
  const permanentDeleteFile = usePermanentDeleteFile();
  const [pending, setPending] = useState<Pending | null>(null);
  const [emptying, setEmptying] = useState(false);
  const hasContent = (folders?.length ?? 0) > 0 || (files?.length ?? 0) > 0;

  const emptyTrash = async () => {
    setEmptying(true);
    let failed = 0;
    // One at a time: deleting a folder also removes what is inside it, and the rest may already be gone.
    const attempt = async (run: () => Promise<void>) => {
      try {
        await run();
      } catch (error) {
        if (!(error instanceof ApiError && error.status === 404)) failed += 1;
      }
    };
    for (const folder of folders ?? []) await attempt(() => foldersApi.deletePermanent(folder.id));
    for (const file of files ?? []) await attempt(() => filesApi.deletePermanent(file.id));
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['folders'] }),
      queryClient.invalidateQueries({ queryKey: ['files'] }),
      queryClient.invalidateQueries({ queryKey: ['organization'] }),
    ]);
    setEmptying(false);
    setPending(null);
    if (failed > 0) toast.error(`${failed} item${failed === 1 ? '' : 's'} couldn't be deleted.`);
    else toast.success('Trash emptied');
  };

  const confirmDelete = () => {
    if (!pending) return;
    if (pending.kind === 'all') {
      void emptyTrash();
      return;
    }
    if (pending.type === 'folder') permanentDeleteFolder.mutate(pending.id);
    else permanentDeleteFile.mutate(pending.id);
    setPending(null);
  };

  const actions = (deletedAt: string | null, restore: () => void, remove: () => void) => (
    <>
      <span className="hidden text-xs tabular-nums text-muted-foreground sm:inline">{daysLeft(deletedAt)}</span>
      <Button variant="ghost" size="icon" onClick={restore} title="Restore" aria-label="Restore"><RotateCcw className="size-4" /></Button>
      <Button variant="ghost" size="icon" onClick={remove} title="Delete forever" aria-label="Delete forever"><Trash2 className="size-4 text-destructive" /></Button>
    </>
  );

  return (
    <div>
      <PageHeader
        title="Trash"
        description="Items in Trash are automatically deleted forever after 30 days."
        actions={
          hasContent && (
            <Button variant="outline" onClick={() => setPending({ kind: 'all' })} className="text-destructive hover:text-destructive">
              <Trash2 className="size-4" />
              Empty trash
            </Button>
          )
        }
      />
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
              name={<span title={folder.name}>{folder.name}</span>}
              trailing={actions(folder.deletedAt, () => restoreFolder.mutate(folder.id), () => setPending({ kind: 'one', id: folder.id, name: folder.name, type: 'folder' }))}
            />
          ))}
          {files?.map((file) => (
            <ListRow
              key={file.id}
              icon={<FileTypeIcon name={file.name} className="size-5" />}
              name={<span title={file.name}>{file.name}</span>}
              trailing={actions(file.deletedAt, () => restoreFile.mutate(file.id), () => setPending({ kind: 'one', id: file.id, name: file.name, type: 'file' }))}
            />
          ))}
        </ListCard>
      )}

      <Dialog open={pending !== null} onOpenChange={(open) => !open && !emptying && setPending(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <TriangleAlert className="size-5 text-destructive" />
              {pending?.kind === 'all' ? 'Empty trash?' : 'Delete item permanently?'}
            </DialogTitle>
          </DialogHeader>
          <p className="break-all text-sm text-muted-foreground">
            {pending?.kind === 'all' ? (
              'Everything in Trash will be deleted forever. This action cannot be undone.'
            ) : (
              <>Permanently delete <span className="font-medium text-foreground">{pending?.name}</span>? This action cannot be undone.</>
            )}
          </p>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setPending(null)} disabled={emptying}>Cancel</Button>
            <Button variant="destructive" onClick={confirmDelete} disabled={emptying}>
              {emptying ? 'Deleting…' : pending?.kind === 'all' ? 'Empty trash' : 'Delete forever'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}