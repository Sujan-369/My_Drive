import { Folder, Star } from 'lucide-react';
import { useFolderStarred, useToggleStarFolder } from '../folders/useFolders';
import { useFileStarred, useToggleStarFile } from '../files/useFiles';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/EmptyState';
import { FileTypeIcon } from '@/components/FileTypeIcon';
import { ListCard, ListRow } from '@/components/ListCard';
import { PageHeader } from '@/components/PageHeader';
import { ListSkeleton } from '@/components/skeletons';

export function StarredScreen() {
  const { data: folders, isLoading: foldersLoading } = useFolderStarred();
  const { data: files, isLoading: filesLoading } = useFileStarred();
  const toggleFolder = useToggleStarFolder(null);
  const toggleFile = useToggleStarFile(null);
  const hasContent = (folders?.length ?? 0) > 0 || (files?.length ?? 0) > 0;
  const unstar = (onClick: () => void) => (
    <Button variant="ghost" size="icon" aria-label="Remove star" onClick={onClick}>
      <Star className="size-4 fill-primary text-primary" />
    </Button>
  );

  return (
    <div>
      <PageHeader title="Starred" description="Quick access to your important files and folders." />
      {foldersLoading || filesLoading ? (
        <ListSkeleton />
      ) : !hasContent ? (
        <div className="py-4">
          <EmptyState variant="star" title="Nothing starred yet" description="Star important files and folders for quick access." />
        </div>
      ) : (
        <ListCard>
          {folders?.map((folder) => (
            <ListRow key={folder.id} icon={<Folder className="size-5 text-primary/80" />} name={folder.name} trailing={unstar(() => toggleFolder.mutate({ id: folder.id, starred: true }))} />
          ))}
          {files?.map((file) => (
            <ListRow key={file.id} icon={<FileTypeIcon name={file.name} className="size-5" />} name={file.name} trailing={unstar(() => toggleFile.mutate({ id: file.id, starred: true }))} />
          ))}
        </ListCard>
      )}
    </div>
  );
}