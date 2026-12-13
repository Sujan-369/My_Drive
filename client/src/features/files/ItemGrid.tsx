import { motion } from 'motion/react';
import { Folder, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FileTypeIcon } from '@/components/FileTypeIcon';
import { formatBytes } from '@/lib/formatBytes';
import type { FolderResponse } from '../folders/foldersApi';
import type { FileResponse } from './filesApi';
import { RowActions } from './RowActions';
import { SelectBox } from './SelectBox';
import type { Target } from './types';

interface ItemGridProps {
  folders: FolderResponse[];
  files: FileResponse[];
  selected: Set<string>;
  selectionActive: boolean;
  onToggleSelect: (key: string) => void;
  onOpenFolder: (id: string, name: string) => void;
  onOpenFile: (id: string) => void;
  onToggleStarFolder: (id: string, starred: boolean) => void;
  onToggleStarFile: (id: string, starred: boolean) => void;
  onShare: (target: Target) => void;
  onRename: (target: Target) => void;
  onMove: (target: Target) => void;
  onDelete: (target: Target) => void;
  onDownload: (id: string, name: string) => void;
}

const container = { hidden: {}, visible: { transition: { staggerChildren: 0.02 } } };
const card = { hidden: { opacity: 0, scale: 0.97 }, visible: { opacity: 1, scale: 1 } };
const formatDate = (iso: string) => new Date(iso).toLocaleDateString([], { month: 'short', day: 'numeric' });
const cardClass = (isSelected: boolean) =>
  `group relative flex flex-col overflow-hidden rounded-xl border bg-card/40 transition-colors hover:bg-card/70 ${
    isSelected ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/40'
  }`;

export function ItemGrid({
  folders,
  files,
  selected,
  selectionActive,
  onToggleSelect,
  onOpenFolder,
  onOpenFile,
  onToggleStarFolder,
  onToggleStarFile,
  onShare,
  onRename,
  onMove,
  onDelete,
  onDownload,
}: ItemGridProps) {
  const selectBoxClass = `absolute left-2 top-2 ${
    selectionActive ? '' : 'sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100'
  }`;
  const sharedBadge = 'absolute right-2 top-2 rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-medium text-primary';

  return (
    <motion.div
      className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
      variants={container}
      initial="hidden"
      animate="visible"
    >
      {folders.map((folder) => {
        const key = `folders:${folder.id}`;
        const target: Target = { type: 'folders', id: folder.id, name: folder.name };
        return (
          <motion.div key={folder.id} variants={card} className={cardClass(selected.has(key))}>
            <button
              type="button"
              onClick={() => onOpenFolder(folder.id, folder.name)}
              aria-label={`Open ${folder.name}`}
              className="flex h-28 items-center justify-center bg-muted/30"
            >
              <Folder className="size-12 fill-primary/15 text-primary" strokeWidth={1.5} />
            </button>
            <SelectBox checked={selected.has(key)} onChange={() => onToggleSelect(key)} label={`Select ${folder.name}`} className={selectBoxClass} />
            {folder.isShared && <span className={sharedBadge}>Shared</span>}
            <div className="flex items-center gap-0.5 border-t border-border py-1.5 pl-3 pr-1">
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm">{folder.name}</div>
                <div className="text-xs text-muted-foreground">{formatDate(folder.modifiedAt)}</div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                aria-label={folder.isStarred ? `Remove star from ${folder.name}` : `Star ${folder.name}`}
                aria-pressed={folder.isStarred}
                onClick={() => onToggleStarFolder(folder.id, folder.isStarred)}
              >
                <Star className={`size-4 ${folder.isStarred ? 'fill-primary text-primary' : 'text-muted-foreground'}`} />
              </Button>
              <RowActions
                onShare={() => onShare(target)}
                onRename={() => onRename(target)}
                onMove={() => onMove(target)}
                onDelete={() => onDelete(target)}
              />
            </div>
          </motion.div>
        );
      })}
      {files.map((file) => {
        const key = `files:${file.id}`;
        const target: Target = { type: 'files', id: file.id, name: file.name };
        return (
          <motion.div key={file.id} variants={card} className={cardClass(selected.has(key))}>
            <button
              type="button"
              onClick={() => onOpenFile(file.id)}
              aria-label={`Open ${file.name}`}
              className="flex h-28 items-center justify-center bg-muted/30"
            >
              <FileTypeIcon name={file.name} className="size-12" strokeWidth={1.5} />
            </button>
            <SelectBox checked={selected.has(key)} onChange={() => onToggleSelect(key)} label={`Select ${file.name}`} className={selectBoxClass} />
            {file.isShared && <span className={sharedBadge}>Shared</span>}
            <div className="flex items-center gap-0.5 border-t border-border py-1.5 pl-3 pr-1">
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm">{file.name}</div>
                <div className="text-xs text-muted-foreground">
                  {formatBytes(file.size)} · {formatDate(file.modifiedAt)}
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                aria-label={file.isStarred ? `Remove star from ${file.name}` : `Star ${file.name}`}
                aria-pressed={file.isStarred}
                onClick={() => onToggleStarFile(file.id, file.isStarred)}
              >
                <Star className={`size-4 ${file.isStarred ? 'fill-primary text-primary' : 'text-muted-foreground'}`} />
              </Button>
              <RowActions
                onShare={() => onShare(target)}
                onRename={() => onRename(target)}
                onMove={() => onMove(target)}
                onDelete={() => onDelete(target)}
                onDownload={() => onDownload(file.id, file.name)}
              />
            </div>
          </motion.div>
        );
      })}
    </motion.div>
  );
}