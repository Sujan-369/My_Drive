import { createThumbnail, createThumbnailFromUrl, getThumbKind } from '@/lib/thumbnails';
import { filesApi } from './filesApi';

interface ThumbTarget {
  id: string;
  name: string;
  size: number;
}

const CONCURRENCY = 2;
const inFlight = new Map<string, Promise<string | null>>();
const triedRemote = new Set<string>();
const waiting: (() => void)[] = [];
const idleListeners = new Set<() => void>();
let running = 0;

function finish() {
  running -= 1;
  const next = waiting.shift();
  if (next) next();
  else if (running === 0) idleListeners.forEach((listener) => listener());
}

function schedule<T>(job: () => Promise<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const start = () => {
      running += 1;
      job().then(resolve, reject).finally(finish);
    };
    if (running < CONCURRENCY) start();
    else waiting.push(start);
  });
}

/** Called once whenever the queue drains, so lists can refresh a single time. */
export function onThumbnailsIdle(listener: () => void) {
  idleListeners.add(listener);
  return () => {
    idleListeners.delete(listener);
  };
}

async function fromRemote(target: ThumbTarget) {
  const { url } = await filesApi.getUrl(target.id);
  return createThumbnailFromUrl(target.name, url, target.size);
}

/**
 * Builds a thumbnail (from the local file just uploaded, or by reading the stored original),
 * uploads it, and resolves to its new URL. Never throws; resolves null when it can't.
 */
export function ensureThumbnail(target: ThumbTarget, source: File | 'remote'): Promise<string | null> {
  if (!getThumbKind(target.name)) return Promise.resolve(null);
  if (source === 'remote') {
    if (triedRemote.has(target.id)) return Promise.resolve(null);
    triedRemote.add(target.id);
  }
  const existing = inFlight.get(target.id);
  if (existing) return existing;

  const task = schedule(async () => {
    try {
      const blob = source === 'remote' ? await fromRemote(target) : await createThumbnail(source);
      if (!blob) return null;
      return (await filesApi.uploadThumbnail(target.id, blob)).url;
    } catch {
      return null; // e.g. 403 for a file we can't edit
    }
  }).finally(() => inFlight.delete(target.id));

  inFlight.set(target.id, task);
  return task;
}