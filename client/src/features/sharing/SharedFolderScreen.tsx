import { useState } from 'react';
import { ChevronRight, Download, Folder } from 'lucide-react';
import { useFolders } from '../folders/useFolders';
import { useFiles } from '../files/useFiles';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/EmptyState';
import { FileTypeIcon } from '@/components/FileTypeIcon';
import { ListCard, ListRow } from '@/components/ListCard';
import { PageHeader } from '@/components/PageHeader';
import { ListSkeleton } from '@/components/skeletons';
import { downloadFile } from '@/lib/downloadFile';
import { formatRelativeTime } from '@/lib/format';
import { formatBytes } from '@/lib/formatBytes';

interface Crumb {
  id: string;
  name: string;
}

interface SharedFolderScreenProps {
  root: Crumb;
  onBack: () => void;
  onOpenPreview: (fileId: string) => void;
}

/** A read-only view into a folder someone shared: browse, preview and download. */
export function SharedFolderScreen({ root, onBack, onOpenPreview }: SharedFolderScreenProps) {
  const [crumbs, setCrumbs] = useState<Crumb[]>([root]);
  const current = crumbs[crumbs.length - 1];
  const { data: folders, isLoading: foldersLoading } = useFolders(current.id);
  const { data: files, isLoading: filesLoading } = useFiles(current.id);
  const isEmpty = (folders?.length ?? 0) === 0 && (files?.length ?? 0) === 0;

  return (
    <div>
      <nav aria-label="Breadcrumb" className="mb-3 flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
        <button onClick={onBack} className="rounded px-1.5 py-1 transition-colors hover:bg-foreground/5 hover:text-foreground">
          Shared with me
        </button>
        {crumbs.map((crumb, index) => (
          <span key={crumb.id} className="flex items-center gap-1">
            <ChevronRight className="size-3.5" />
            <button
              onClick={() => setCrumbs((prev) => prev.slice(0, index + 1))}
              className={`rounded px-1.5 py-1 transition-colors hover:bg-foreground/5 hover:text-foreground ${index === crumbs.length - 1 ? 'font-medium text-foreground' : ''}`}
            >
              {crumb.name}
            </button>
          </span>
        ))}
      </nav>

      <PageHeader title={current.name} description="Shared with you. You can browse, preview and download." />

      {foldersLoading || filesLoading ? (
        <ListSkeleton />
      ) : isEmpty ? (
        <div className="py-4">
          <EmptyState variant="folder" title="This folder is empty" description="Nothing has been added here yet." />
        </div>
      ) : (
        <ListCard>
          {folders?.map((folder) => (
            <ListRow
              key={folder.id}
              icon={<Folder className="size-5 text-primary/80" />}
              name={<span title={folder.name}>{folder.name}</span>}
              onOpen={() => setCrumbs((prev) => [...prev, { id: folder.id, name: folder.name }])}
              trailing={<span className="text-xs text-muted-foreground">{formatRelativeTime(folder.modifiedAt)}</span>}
            />
          ))}
          {files?.map((file) => (
            <ListRow
              key={file.id}
              icon={<FileTypeIcon name={file.name} className="size-5" />}
              name={<span title={file.name}>{file.name}</span>}
              onOpen={() => onOpenPreview(file.id)}
              trailing={
                <>
                  <span className="text-xs tabular-nums text-muted-foreground">{formatBytes(file.size)}</span>
                  <Button variant="ghost" size="icon" onClick={() => void downloadFile(file.id, file.name)} title="Download" aria-label={`Download ${file.name}`}>
                    <Download className="size-4" />
                  </Button>
                </>
              }
            />
          ))}
        </ListCard>
      )}
    </div>
  );
}