import { useRef } from 'react';
import { Upload } from 'lucide-react';
import type { AuthResponse } from '../auth/authApi';
import { useRecentFiles, useUploadFiles } from '../files/useFiles';
import { useCreateFolder } from '../folders/useFolders';
import { NewFolderDialog } from '../folders/NewFolderDialog';
import { useUploadPolicy } from '../organization/useOrganization';
import { DropOverlay } from '../files/DropOverlay';
import { UploadErrors } from '../files/UploadErrors';
import { useFileDrop } from '../files/useFileDrop';
import { useViewMode } from '../files/useViewMode';
import { ClearRecentButton } from '../activity/ClearRecentButton';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/EmptyState';
import { FileTypeIcon } from '@/components/FileTypeIcon';
import { FileThumb } from '@/components/FileThumb';
import { ListCard, ListRow } from '@/components/ListCard';
import { PageHeader } from '@/components/PageHeader';
import { GridSkeleton, ListSkeleton } from '@/components/skeletons';
import { ViewToggle } from '@/components/ViewToggle';
import { formatRelativeTime } from '@/lib/format';
import { formatBytes } from '@/lib/formatBytes';
import { RECENT_FILES_COUNT } from '@/lib/prefetch';

interface HomeScreenProps {
  auth: AuthResponse;
  onOpenPreview: (fileId: string) => void;
}

export function HomeScreen({ auth, onOpenPreview }: HomeScreenProps) {
  const firstName = auth.displayName?.split(' ')[0] || 'there';
  const { data: recentFiles, isLoading } = useRecentFiles(RECENT_FILES_COUNT);
  const { data: policy } = useUploadPolicy();
  const [viewMode, setViewMode] = useViewMode('home');
  const uploader = useUploadFiles(null);
  const createFolder = useCreateFolder(null);
  const drop = useFileDrop((files) => void uploader.uploadAll(files));
  const fileInputRef = useRef<HTMLInputElement>(null);

  const limitHint = policy ? `Up to ${formatBytes(policy.maxFileBytes)} per file` : undefined;
  const openPicker = () => fileInputRef.current?.click();

  return (
    <div {...drop.props} className="relative min-h-full">
      {drop.isDragging && <DropOverlay hint={limitHint} />}

      <PageHeader
        title={`Welcome back, ${firstName}`}
        description="Pick up where you left off."
        actions={
          <>
            <NewFolderDialog onCreate={(name, options) => createFolder.mutate(name, options)} isPending={createFolder.isPending} error={createFolder.error?.message} />
            <Button onClick={openPicker} disabled={uploader.isPending} title={limitHint}>
              <Upload className="size-4" />
              {uploader.isPending ? 'Uploading…' : 'Upload'}
            </Button>
          </>
        }
      />
      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={(e) => {
          const selected = Array.from(e.target.files ?? []);
          if (selected.length > 0) void uploader.uploadAll(selected);
          e.target.value = '';
        }}
      />
      <UploadErrors errors={uploader.errors} onDismiss={uploader.clearErrors} />

      <section aria-labelledby="recent-heading">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="recent-heading" className="text-sm font-semibold">Recent files</h2>
          <div className="flex items-center gap-1">
            <ViewToggle value={viewMode} onChange={setViewMode} />
            <ClearRecentButton />
          </div>
        </div>

        {isLoading ? (
          viewMode === 'grid' ? <GridSkeleton count={RECENT_FILES_COUNT} /> : <ListSkeleton />
        ) : (recentFiles?.length ?? 0) === 0 ? (
          <EmptyState
            variant="files"
            title="No files yet"
            description="Upload your first file, or drop it anywhere on this page."
            action={<Button onClick={openPicker}><Upload className="size-4" />Upload a file</Button>}
          />
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {recentFiles?.map((file) => (
              <button
                key={file.id}
                type="button"
                title={file.name}
                onClick={() => onOpenPreview(file.id)}
                className="cv-tile overflow-hidden rounded-xl border border-border bg-card text-left transition-colors hover:border-primary/40"
              >
                <div className="flex h-28 items-center justify-center bg-muted/60">
                  <FileThumb file={file} />
                </div>
                <div className="p-3">
                  <div className="truncate text-sm font-medium">{file.name}</div>
                  <div className="flex flex-wrap gap-x-2 text-xs tabular-nums text-muted-foreground">
                    <span>{formatBytes(file.size)}</span>
                    <span>{formatRelativeTime(file.modifiedAt)}</span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        ) : (
          <ListCard>
            {recentFiles?.map((file) => (
              <ListRow
                key={file.id}
                icon={<FileTypeIcon name={file.name} className="size-4" />}
                name={<span title={file.name}>{file.name}</span>}
                onOpen={() => onOpenPreview(file.id)}
                trailing={<span className="text-xs text-muted-foreground">{formatRelativeTime(file.modifiedAt)}</span>}
              />
            ))}
          </ListCard>
        )}
      </section>
    </div>
  );
}