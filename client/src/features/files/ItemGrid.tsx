import type { HTMLAttributes } from 'react';
import { Folder } from 'lucide-react';
import { FileTypeIcon } from '@/components/FileTypeIcon';
import { formatModified } from '@/lib/format';
import { formatBytes } from '@/lib/formatBytes';
import { cn } from '@/lib/utils';
import type { FolderResponse } from '../folders/foldersApi';
import type { FileResponse } from './filesApi';
import { SharedBadge, StarButton } from './ItemBits';
import { RowActions } from './RowActions';
import { SelectBox } from './SelectBox';
import type { Target } from './types';

interface ItemGridProps {
  folders: FolderResponse[];
  files: FileResponse[];
  selected: Set<string>;
  selectionActive: boolean;
  draggedKeys: Set<string>;
  dropTarget: string | undefined;
  dragProps: (item: Target) => HTMLAttributes<HTMLElement>;
  dropProps: (folderId: string | null, key: string) => HTMLAttributes<HTMLElement>;
  onToggleSelect: (key: string) => void;
  onOpenFolder: (id: string, name: string) => void;
  onHoverFolder: (id: string) => void;
  onOpenFile: (id: string) => void;
  onToggleStarFolder: (id: string, starred: boolean) => void;
  onToggleStarFile: (id: string, starred: boolean) => void;
  onShare: (target: Target) => void;
  onRename: (target: Target) => void;
  onMove: (target: Target) => void;
  onDelete: (target: Target) => void;
  onDownload: (id: string, name: string) => void;
}

const tileClass = (selected: boolean, dropping: boolean, dragged: boolean) =>
  cn(
    'cv-tile group relative flex flex-col overflow-hidden rounded-xl border bg-card transition-colors',
    dropping ? 'border-primary bg-primary/10' : selected ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/40',
    dragged && 'opacity-40'
  );

export function ItemGrid(props: ItemGridProps) {
  const { folders, files, selected, selectionActive, draggedKeys, dropTarget, dragProps, dropProps } = props;
  const selectBoxClass = cn('absolute left-2 top-2', !selectionActive && 'sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100');

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {folders.map((folder) => {
        const target: Target = { type: 'folders', id: folder.id, name: folder.name };
        const key = `folders:${folder.id}`;
        return (
          <div
            key={folder.id}
            {...dragProps(target)}
            {...dropProps(folder.id, folder.id)}
            className={tileClass(selected.has(key), dropTarget === folder.id, draggedKeys.has(key))}
          >
            <button
              type="button"
              onClick={() => props.onOpenFolder(folder.id, folder.name)}
              onPointerEnter={() => props.onHoverFolder(folder.id)}
              aria-label={`Open ${folder.name}`}
              className="flex h-28 w-full items-center justify-center bg-muted/60"
            >
              <Folder className="size-12 fill-primary/15 text-primary" strokeWidth={1.5} />
            </button>
            <SelectBox checked={selected.has(key)} onChange={() => props.onToggleSelect(key)} label={`Select ${folder.name}`} className={selectBoxClass} />
            {folder.isShared && <SharedBadge className="absolute right-2 top-2" />}
            <div className="flex items-center gap-0.5 border-t border-border py-1.5 pl-3 pr-1">
              <div className="min-w-0 flex-1" title={`${folder.name}\nModified ${new Date(folder.modifiedAt).toLocaleString()}`}>
                <div className="truncate text-sm font-medium">{folder.name}</div>
                <div className="text-xs text-muted-foreground">{formatModified(folder.modifiedAt)}</div>
              </div>
              <StarButton starred={folder.isStarred} name={folder.name} onClick={() => props.onToggleStarFolder(folder.id, folder.isStarred)} />
              <RowActions
                onShare={() => props.onShare(target)}
                onRename={() => props.onRename(target)}
                onMove={() => props.onMove(target)}
                onDelete={() => props.onDelete(target)}
              />
            </div>
          </div>
        );
      })}
      {files.map((file) => {
        const target: Target = { type: 'files', id: file.id, name: file.name };
        const key = `files:${file.id}`;
        return (
          <div key={file.id} {...dragProps(target)} className={tileClass(selected.has(key), false, draggedKeys.has(key))}>
            <button
              type="button"
              onClick={() => props.onOpenFile(file.id)}
              aria-label={`Open ${file.name}`}
              className="flex h-28 w-full items-center justify-center bg-muted/60"
            >
              <FileTypeIcon name={file.name} className="size-12" strokeWidth={1.5} />
            </button>
            <SelectBox checked={selected.has(key)} onChange={() => props.onToggleSelect(key)} label={`Select ${file.name}`} className={selectBoxClass} />
            {file.isShared && <SharedBadge className="absolute right-2 top-2" />}
            <div className="flex items-center gap-0.5 border-t border-border py-1.5 pl-3 pr-1">
              <div className="min-w-0 flex-1" title={file.name}>
                <div className="truncate text-sm font-medium">{file.name}</div>
                <div className="flex flex-wrap gap-x-2 text-xs tabular-nums text-muted-foreground">
                  <span>{formatBytes(file.size)}</span>
                  <span>{formatModified(file.modifiedAt)}</span>
                </div>
              </div>
              <StarButton starred={file.isStarred} name={file.name} onClick={() => props.onToggleStarFile(file.id, file.isStarred)} />
              <RowActions
                onShare={() => props.onShare(target)}
                onRename={() => props.onRename(target)}
                onMove={() => props.onMove(target)}
                onDelete={() => props.onDelete(target)}
                onDownload={() => props.onDownload(file.id, file.name)}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}