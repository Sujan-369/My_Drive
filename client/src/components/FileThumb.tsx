import { useEffect, useState } from 'react';
import { FileTypeIcon } from '@/components/FileTypeIcon';
import type { FileResponse } from '@/features/files/filesApi';
import { ensureThumbnail } from '@/features/files/thumbnailQueue';
import { getThumbKind } from '@/lib/thumbnails';
import { cn } from '@/lib/utils';

/** A tile preview: the stored thumbnail when there is one, the type icon otherwise (never blank). */
export function FileThumb({ file }: { file: FileResponse }) {
  const thumbnailable = getThumbKind(file.name) !== null;
  const [src, setSrc] = useState<string | null>(file.thumbnailUrl ?? null);
  const [loaded, setLoaded] = useState(false);
  const [triedBackfill, setTriedBackfill] = useState(false);

  useEffect(() => {
    setSrc(file.thumbnailUrl ?? null);
    setLoaded(false);
  }, [file.thumbnailUrl]);

  const handleError = () => {
    setLoaded(false);
    if (triedBackfill) return;
    setTriedBackfill(true);
    // The stored thumbnail doesn't exist yet (an older file): build it once and keep it.
    void ensureThumbnail({ id: file.id, name: file.name, size: file.size }, 'remote').then((url) => {
      if (url) setSrc(url);
    });
  };

  return (
    <span className="relative flex size-full items-center justify-center overflow-hidden">
      <FileTypeIcon name={file.name} className={cn('size-12 transition-opacity', loaded && 'opacity-0')} strokeWidth={1.5} />
      {thumbnailable && src && (
        <img
          src={src}
          alt=""
          loading="lazy"
          decoding="async"
          draggable={false}
          onLoad={() => setLoaded(true)}
          onError={handleError}
          className={cn(
            'absolute inset-0 size-full object-cover object-top transition-opacity duration-200',
            loaded ? 'opacity-100' : 'opacity-0'
          )}
        />
      )}
    </span>
  );
}