import { Download, Folder } from 'lucide-react';
import { useSharedWithMe } from './useSharing';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/EmptyState';
import { FileTypeIcon } from '@/components/FileTypeIcon';
import { ListCard, ListRow } from '@/components/ListCard';
import { PageHeader } from '@/components/PageHeader';
import { ListSkeleton } from '@/components/skeletons';
import { downloadFile } from '@/lib/downloadFile';
import { cn } from '@/lib/utils';

interface SharedWithMeScreenProps {
  onOpenPreview: (fileId: string) => void;
  onOpenFolder: (id: string, name: string) => void;
}

export function SharedWithMeScreen({ onOpenPreview, onOpenFolder }: SharedWithMeScreenProps) {
  const { data: shares, isLoading } = useSharedWithMe();

  return (
    <div>
      <PageHeader title="Shared with me" description="Files and folders other people have shared with you." />
      {isLoading ? (
        <ListSkeleton />
      ) : (shares?.length ?? 0) === 0 ? (
        <div className="py-4">
          <EmptyState variant="share" title="Nothing shared with you yet" description="When someone shares a file or folder with you, it appears here." />
        </div>
      ) : (
        <ListCard>
          {shares?.map((share) => (
            <ListRow
              key={share.shareId}
              icon={share.resourceType === 'Folder' ? <Folder className="size-5 text-primary/80" /> : <FileTypeIcon name={share.resourceName} className="size-5" />}
              name={<span title={share.resourceName}>{share.resourceName}</span>}
              onOpen={() =>
                share.resourceType === 'Folder' ? onOpenFolder(share.resourceId, share.resourceName) : onOpenPreview(share.resourceId)
              }
              trailing={
                <>
                  <span className="hidden items-center gap-1.5 text-xs text-muted-foreground sm:flex">
                    {share.sharedByPictureUrl ? (
                      <img src={share.sharedByPictureUrl} alt="" className="size-5 rounded-full" referrerPolicy="no-referrer" />
                    ) : (
                      <span className="flex size-5 items-center justify-center rounded-full bg-primary/10 text-[10px] font-medium text-primary">{share.sharedByName.charAt(0).toUpperCase()}</span>
                    )}
                    {share.sharedByName}
                  </span>
                  <span className={cn('rounded-full px-2 py-0.5 text-xs', share.permission === 'Editor' ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground')}>{share.permission}</span>
                  {share.resourceType === 'File' && (
                    <Button variant="ghost" size="icon" onClick={() => void downloadFile(share.resourceId, share.resourceName)} title="Download" aria-label="Download">
                      <Download className="size-4" />
                    </Button>
                  )}
                </>
              }
            />
          ))}
        </ListCard>
      )}
    </div>
  );
}