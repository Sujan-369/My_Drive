import { useState } from 'react';

export type ViewMode = 'list' | 'grid';

const KEY = 'sanchay:view-mode';

function read(): ViewMode {
  try {
    return localStorage.getItem(KEY) === 'grid' ? 'grid' : 'list';
  } catch {
    return 'list';
  }
}

export function useViewMode() {
  const [mode, setMode] = useState<ViewMode>(read);
  const update = (next: ViewMode) => {
    setMode(next);
    try {
      localStorage.setItem(KEY, next);
    } catch {
      // Storage can be unavailable (private mode); the choice just won't persist.
    }
  };
  return [mode, update] as const;
}