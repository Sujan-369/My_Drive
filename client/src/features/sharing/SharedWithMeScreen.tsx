import { useSharedWithMe } from './useSharing';
import { Folder, Download, Users } from 'lucide-react';
import { FileTypeIcon } from '@/components/FileTypeIcon';
import { Button } from '@/components/ui/button';
import { downloadFile } from '@/lib/downloadFile';

export function SharedWithMeScreen() {
  const { data: shares, isLoading } = useSharedWithMe();

  const handleDownload = (fileId: string, fileName: string) => {
    downloadFile(fileId, fileName);
  };

  return (
    <div>
      {isLoading && <p className="text-sm text-muted-foreground">Loading...</p>}
      {!isLoading && (shares?.length ?? 0) === 0 && (
        <div className="rounded-xl border border-border px-4 py-16 text-center">
          <Users className="mx-auto mb-3 size-8 text-muted-foreground/50" />
          <p className="text-sm text-muted-foreground">Nothing has been shared with you yet.</p>
        </div>
      )}
      {!isLoading && shares && shares.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-border">
          <div className="divide-y divide-border">
            {shares.map((share) => (
              <div key={share.shareId} className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-white/3">
                {share.resourceType === 'Folder' ? (
                  <Folder className="size-4 shrink-0 text-muted-foreground" />
                ) : (
                  <FileTypeIcon name={share.resourceName} className="size-4 shrink-0" />
                )}
                <span className="min-w-0 flex-1 truncate text-sm">{share.resourceName}</span>
                <div className="flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground">
                  {share.sharedByPictureUrl ? (
                    <img src={share.sharedByPictureUrl} alt={share.sharedByName} className="size-5 rounded-full" referrerPolicy="no-referrer" />
                  ) : (
                    <div className="flex size-5 items-center justify-center rounded-full bg-primary/10 text-[10px] font-medium text-primary">
                      {share.sharedByName.charAt(0).toUpperCase()}
                    </div>
                  )}
                  {share.sharedByName}
                </div>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs ${share.permission === 'Editor' ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}>
                  {share.permission}
                </span>
                {share.resourceType === 'File' && (
                  <Button variant="ghost" size="icon" onClick={() => handleDownload(share.resourceId, share.resourceName)} title="Download">
                    <Download className="size-4" />
                  </Button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}