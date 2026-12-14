import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Download, Star } from 'lucide-react';
import { useFileDetail, useFileShares } from './usePreview';
import { PreviewPane } from './PreviewPane';
import { Button } from '@/components/ui/button';
import { PreviewSkeleton } from '@/components/skeletons';
import { downloadFile } from '@/lib/downloadFile';
import { formatBytes } from '@/lib/formatBytes';

interface PreviewScreenProps {
  fileId: string;
  onBack: () => void;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
}

export function PreviewScreen({ fileId, onBack }: PreviewScreenProps) {
  const { data: file, isLoading } = useFileDetail(fileId);
  const { data: shares } = useFileShares(fileId, file?.isOwner === true);
  const queryClient = useQueryClient();

  useEffect(() => {
    queryClient.invalidateQueries({ queryKey: ['files', 'recent'] });
  }, [fileId, queryClient]);

  if (isLoading || !file) return <PreviewSkeleton />;

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <Button variant="ghost" size="icon" onClick={onBack} className="shrink-0" aria-label="Back">
            <ArrowLeft className="size-4" />
          </Button>
          <span className="truncate font-medium" title={file.name}>{file.name}</span>
          {file.isStarred && <Star className="size-4 shrink-0 fill-primary text-primary" />}
        </div>
        <Button variant="outline" onClick={() => void downloadFile(file.id, file.name)} className="shrink-0">
          <Download className="size-4" />
          <span className="hidden sm:inline">Download</span>
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-border bg-card p-3 sm:p-5 lg:col-span-2">
          <PreviewPane key={file.id} fileId={file.id} name={file.name} size={file.size} />
        </div>

        <div className="space-y-6">
          <div className="rounded-xl border border-border bg-card p-4">
            <h3 className="mb-3 text-sm font-semibold">Properties</h3>
            <dl className="space-y-2 text-sm">
              <div>
                <dt className="text-xs text-muted-foreground">Size</dt>
                <dd className="tabular-nums">{formatBytes(file.size)}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Created</dt>
                <dd>{formatDate(file.createdAt)}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Modified</dt>
                <dd>{formatDate(file.modifiedAt)}</dd>
              </div>
            </dl>
          </div>

          {file.isOwner && (
            <div className="rounded-xl border border-border bg-card p-4">
              <h3 className="mb-3 text-sm font-semibold">Shared with</h3>
              {(shares?.length ?? 0) === 0 && <p className="text-sm text-muted-foreground">Not shared with anyone yet.</p>}
              <div className="space-y-2">
                {shares?.map((share) => (
                  <div key={share.shareId} className="flex items-center gap-2">
                    {share.pictureUrl ? (
                      <img src={share.pictureUrl} alt={share.displayName} className="size-7 rounded-full" referrerPolicy="no-referrer" />
                    ) : (
                      <div className="flex size-7 items-center justify-center rounded-full bg-primary/10 text-xs font-medium text-primary">
                        {share.displayName.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <span className="min-w-0 flex-1 truncate text-sm">{share.displayName}</span>
                    <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">{share.permission}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="rounded-xl border border-border bg-card p-4">
            <h3 className="mb-3 text-sm font-semibold">Version history</h3>
            <div className="space-y-2">
              {file.versions.map((version, index) => (
                <div key={version.id} className="text-sm">
                  <span className="font-medium">v{file.versions.length - index}</span>
                  <div className="text-xs tabular-nums text-muted-foreground">
                    {formatDate(version.createdAt)} · {formatBytes(version.size)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}