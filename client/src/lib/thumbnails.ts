export type ThumbKind = 'image' | 'video' | 'pdf';

const imageExt = new Set(['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp']);
const videoExt = new Set(['mp4', 'webm', 'mov', 'm4v']);
const MAX_EDGE = 400;
const MAX_REMOTE_BYTES = 25 * 1024 * 1024;

export function getThumbKind(name: string): ThumbKind | null {
  const dot = name.lastIndexOf('.');
  const ext = dot > 0 ? name.slice(dot + 1).toLowerCase() : '';
  if (imageExt.has(ext)) return 'image';
  if (videoExt.has(ext)) return 'video';
  if (ext === 'pdf') return 'pdf';
  return null;
}

function toWebp(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.8));
}

function scaledCanvas(width: number, height: number) {
  const scale = Math.min(1, MAX_EDGE / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  return canvas;
}

async function imageToThumb(blob: Blob): Promise<Blob | null> {
  const bitmap = await createImageBitmap(blob);
  try {
    const canvas = scaledCanvas(bitmap.width, bitmap.height);
    canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return await toWebp(canvas);
  } finally {
    bitmap.close();
  }
}

function videoToThumb(src: string, crossOrigin: boolean): Promise<Blob | null> {
  return new Promise((resolve) => {
    const video = document.createElement('video');
    video.muted = true;
    video.preload = 'metadata';
    video.playsInline = true;
    if (crossOrigin) video.crossOrigin = 'anonymous';

    const done = (blob: Blob | null) => {
      clearTimeout(timeout);
      video.removeAttribute('src');
      video.load();
      resolve(blob);
    };
    const timeout = setTimeout(() => done(null), 15000);

    video.onerror = () => done(null);
    video.onloadedmetadata = () => {
      video.currentTime = Math.min(1, (video.duration || 2) / 4);
    };
    video.onseeked = () => {
      if (!video.videoWidth) return done(null);
      try {
        const canvas = scaledCanvas(video.videoWidth, video.videoHeight);
        canvas.getContext('2d')?.drawImage(video, 0, 0, canvas.width, canvas.height);
        void toWebp(canvas).then(done);
      } catch {
        done(null);
      }
    };
    video.src = src;
  });
}

async function pdfThumb(data: ArrayBuffer): Promise<Blob | null> {
  // pdf.js is large, so it is only loaded when a PDF actually needs a thumbnail.
  const { pdfToThumb } = await import('./pdfThumbnail');
  return pdfToThumb(data);
}

/** Builds a small WebP preview from a file the user just picked. Returns null if it can't. */
export async function createThumbnail(file: File): Promise<Blob | null> {
  const kind = getThumbKind(file.name);
  try {
    if (kind === 'image') return await imageToThumb(file);
    if (kind === 'video') {
      const url = URL.createObjectURL(file);
      try {
        return await videoToThumb(url, false);
      } finally {
        URL.revokeObjectURL(url);
      }
    }
    if (kind === 'pdf') return await pdfThumb(await file.arrayBuffer());
  } catch {
    // Unsupported or corrupt: the tile simply keeps its icon.
  }
  return null;
}

/** Same, for a file that already lives in storage. Needs the storage CORS rule. */
export async function createThumbnailFromUrl(name: string, url: string, size: number): Promise<Blob | null> {
  const kind = getThumbKind(name);
  try {
    if (kind === 'video') return await videoToThumb(url, true);
    if ((kind === 'image' || kind === 'pdf') && size <= MAX_REMOTE_BYTES) {
      const response = await fetch(url, { mode: 'cors' });
      if (!response.ok) return null;
      return kind === 'image' ? await imageToThumb(await response.blob()) : await pdfThumb(await response.arrayBuffer());
    }
  } catch {
    // CORS not configured, or the file can't be decoded: keep the icon.
  }
  return null;
}