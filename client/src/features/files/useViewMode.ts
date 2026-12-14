import { useState } from 'react';

export type ViewMode = 'list' | 'grid';

export function useViewMode(scope = 'files') {
  const key = `sanchay:view-mode:${scope}`;
  const [mode, setMode] = useState<ViewMode>(() => {
    try {
      return localStorage.getItem(key) === 'grid' ? 'grid' : 'list';
    } catch {
      return 'list';
    }
  });
  const update = (next: ViewMode) => {
    setMode(next);
    try {
      localStorage.setItem(key, next);
    } catch {
      // Storage can be unavailable (private mode); the choice just won't persist.
    }
  };
  return [mode, update] as const;
} 