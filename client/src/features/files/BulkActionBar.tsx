import { motion } from 'motion/react';
import { FolderInput, Star, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface BulkActionBarProps {
  count: number;
  allStarred: boolean;
  busy: boolean;
  onClear: () => void;
  onStar: () => void;
  onMove: () => void;
  onDelete: () => void;
}

export function BulkActionBar({ count, allStarred, busy, onClear, onStar, onMove, onDelete }: BulkActionBarProps) {
  return (
    <motion.div
      role="toolbar"
      aria-label="Bulk actions"
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 24 }}
      transition={{ duration: 0.15 }}
      className="fixed inset-x-0 bottom-6 z-40 mx-auto flex w-fit max-w-[calc(100%-2rem)] items-center gap-1 rounded-full border border-border bg-popover/95 px-2 py-1.5 shadow-xl backdrop-blur"
    >
      <Button variant="ghost" size="icon-sm" onClick={onClear} aria-label="Clear selection">
        <X className="size-4" />
      </Button>
      <span className="px-2 text-sm font-medium">{count} selected</span>
      <span className="mx-1 h-5 w-px bg-border" />
      <Button variant="ghost" size="sm" disabled={busy} onClick={onStar} aria-label={allStarred ? 'Unstar selected' : 'Star selected'}>
        <Star className="size-4" />
        <span className="hidden sm:inline">{allStarred ? 'Unstar' : 'Star'}</span>
      </Button>
      <Button variant="ghost" size="sm" disabled={busy} onClick={onMove} aria-label="Move selected">
        <FolderInput className="size-4" />
        <span className="hidden sm:inline">Move</span>
      </Button>
      <Button variant="ghost" size="sm" disabled={busy} onClick={onDelete} aria-label="Delete selected" className="text-destructive hover:text-destructive">
        <Trash2 className="size-4" />
        <span className="hidden sm:inline">Delete</span>
      </Button>
    </motion.div>
  );
}