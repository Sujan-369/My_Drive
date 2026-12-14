import { useRef, useState } from 'react';
import type { HTMLAttributes } from 'react';
import type { Target } from './types';

const HOLD_MS = 150;
// Press-and-hold drag is a mouse interaction; on touch it fights with scrolling.
const canDrag = typeof window !== 'undefined' && window.matchMedia('(pointer: fine)').matches;

export const itemKey = (item: Pick<Target, 'type' | 'id'>) => `${item.type}:${item.id}`;

interface UseItemDragOptions {
  /** Items that travel together when `item` is picked up (the whole selection if it is part of it). */
  getDragItems: (item: Target) => Target[];
  /** Called when items are dropped on a folder (null = the root). */
  onDropOnFolder: (items: Target[], folderId: string | null) => void;
}

export function useItemDrag({ getDragItems, onDropOnFolder }: UseItemDragOptions) {
  const [dragging, setDragging] = useState<Target[]>([]);
  const [dropTarget, setDropTarget] = useState<string | undefined>(undefined);
  const [armedKey, setArmedKey] = useState<string | null>(null);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const disarm = () => {
    if (holdTimer.current) clearTimeout(holdTimer.current);
    holdTimer.current = null;
    setArmedKey(null);
  };
  const reset = () => {
    setDragging([]);
    setDropTarget(undefined);
    disarm();
  };

  const dragProps = (item: Target): HTMLAttributes<HTMLElement> => {
    const key = itemKey(item);
    return {
      draggable: armedKey === key,
      onPointerDown: () => {
        if (canDrag) holdTimer.current = setTimeout(() => setArmedKey(key), HOLD_MS);
      },
      onPointerUp: disarm,
      onPointerLeave: disarm,
      onDragStart: (e) => {
        const items = getDragItems(item);
        setDragging(items);
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', items.map((i) => i.name).join('\n'));
      },
      onDragEnd: reset,
    };
  };

  const dropProps = (folderId: string | null, key: string): HTMLAttributes<HTMLElement> => ({
    onDragOver: (e) => {
      if (dragging.length === 0) return; // OS file drags bubble up to the upload overlay
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      setDropTarget(key);
    },
    onDragLeave: () => setDropTarget((current) => (current === key ? undefined : current)),
    onDrop: (e) => {
      if (dragging.length === 0) return;
      e.preventDefault();
      e.stopPropagation();
      const items = dragging.filter((i) => !(i.type === 'folders' && i.id === folderId));
      reset();
      if (items.length > 0) onDropOnFolder(items, folderId);
    },
  });

  return { dragProps, dropProps, dropTarget, draggedKeys: new Set(dragging.map(itemKey)) };
}