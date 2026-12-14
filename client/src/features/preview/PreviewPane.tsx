import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import { PdfPreview } from './PdfPreview';
import { useFileUrl } from './usePreview';
import { FileTypeIcon } from '@/components/FileTypeIcon';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { apiClient } from '@/lib/apiClient';
import { downloadFile } from '@/lib/downloadFile';
import { formatBytes } from '@/lib/formatBytes';
import { getPreviewKind } from '@/lib/previewKinds';

const MAX_TEXT_BYTES = 1024 * 1024;

interface PaneProps {
  fileId: string;
  name: string;
  size: number;
}

function NoPreview({ fileId, name, size, reason }: PaneProps & { reason?: string }) {
  return (
    <div className="flex flex-col items-center px-6 py-20 text-center">
      <FileTypeIcon name={name} className="mb-4 size-14" strokeWidth={1.25} />
      <p className="max-w-full truncate text-sm font-medium" title={name}>{name}</p>
      <p className="mt-1 text-sm text-muted-foreground">{reason ?? "A preview isn't available for this file type."}</p>
      <p className="mt-0.5 text-xs tabular-nums text-muted-foreground">{formatBytes(size)}</p>
      <Button className="mt-5" onClick={() => void downloadFile(fileId, name)}>
        <Download className="size-4" />
        Download
      </Button>
    </div>
  );
}

function TextPreview(props: PaneProps) {
  const tooLarge = props.size > MAX_TEXT_BYTES;
  const { data, isLoading, isError } = useQuery({
    queryKey: ['files', props.fileId, 'text'],
    queryFn: async () => (await apiClient.getBlob(`/api/files/${props.fileId}/download`)).text(),
    enabled: !tooLarge,
    staleTime: 5 * 60_000,
  });

  if (tooLarge) return <NoPreview {...props} reason="This file is too large to preview as text." />;
  if (isLoading) return <Skeleton className="h-[28rem] w-full rounded-lg" />;
  if (isError || data === undefined) return <NoPreview {...props} reason="Couldn't load this file." />;
  return (
    <pre className="max-h-[75vh] overflow-auto rounded-lg bg-muted/50 p-4 text-xs leading-relaxed whitespace-pre-wrap break-words">
      {data}
    </pre>
  );
}

export function PreviewPane(props: PaneProps) {
  const { fileId, name } = props;
  const kind = getPreviewKind(name);
  const needsUrl = kind === 'image' || kind === 'video' || kind === 'audio' || kind === 'office';
  const { data: link, isLoading, isError } = useFileUrl(fileId, needsUrl);
  const [failed, setFailed] = useState(false);

  if (kind === null) return <NoPreview {...props} />;
  if (kind === 'pdf') return <PdfPreview fileId={fileId} />;
  if (kind === 'text') return <TextPreview {...props} />;
  if (isLoading) return <Skeleton className="h-[28rem] w-full rounded-lg" />;
  if (isError || !link || failed) {
    return (
      <NoPreview
        {...props}
        reason={kind === 'video' ? "This video can't be played in the browser. Download it to watch." : "Couldn't load a preview."}
      />
    );
  }

  if (kind === 'image') {
    return <img src={link.url} alt={name} onError={() => setFailed(true)} className="mx-auto max-h-[75vh] max-w-full rounded-lg object-contain" />;
  }
  if (kind === 'video') {
    return (
      <video
        src={link.url}
        controls
        playsInline
        preload="metadata"
        onError={() => setFailed(true)}
        className="mx-auto max-h-[75vh] w-full rounded-lg bg-black"
      />
    );
  }
  if (kind === 'audio') {
    return (
      <div className="flex flex-col items-center gap-5 px-6 py-16">
        <FileTypeIcon name={name} className="size-14" strokeWidth={1.25} />
        <audio src={link.url} controls preload="metadata" onError={() => setFailed(true)} className="w-full max-w-md" />
      </div>
    );
  }

  // Office documents: Microsoft's viewer renders them from the short-lived URL (it needs a public address).
  if (/^https?:\/\/(localhost|127\.0\.0\.1)/.test(link.url)) {
    return <NoPreview {...props} reason="Office previews need a public file address, so they work on the deployed app only." />;
  }
  return (
    <div>
      <iframe
        title={`Preview of ${name}`}
        src={`https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(link.url)}`}
        className="h-[75vh] w-full rounded-lg border border-border bg-background"
      />
      <p className="mt-2 text-xs text-muted-foreground">
        Rendered by Microsoft Office Online. Very large files may not preview, so use Download if it doesn't load.
      </p>
    </div>
  );
}