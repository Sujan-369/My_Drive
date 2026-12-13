import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useFolders, useCreateFolder, useToggleStarFolder, useRenameFolder, useMoveFolder } from '../folders/useFolders';
import { foldersApi } from '../folders/foldersApi';
import { useFiles, useUploadFiles, useToggleStarFile, useRenameFile, useMoveFile } from './useFiles';
import { filesApi } from './filesApi';
import { useFileDrop } from './useFileDrop';
import { useViewMode } from './useViewMode';
import { DropOverlay } from './DropOverlay';
import { UploadErrors } from './UploadErrors';
import { ItemGrid } from './ItemGrid';
import { BulkActionBar } from './BulkActionBar';
import { SelectBox } from './SelectBox';
import { RowActions } from './RowActions';
import type { Target } from './types';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { FileTypeIcon } from '@/components/FileTypeIcon';
import { NewFolderDialog } from '../folders/NewFolderDialog';
import { RenameDialog } from '../folders/RenameDialog';
import { MoveDialog } from '../folders/MoveDialog';
import { ShareDialog } from '../sharing/ShareDialog';
import { downloadFile } from '@/lib/downloadFile';
import { formatBytes } from '@/lib/formatBytes';
import { Folder, Upload, ChevronRight, Star, List, LayoutGrid } from 'lucide-react';

interface BreadcrumbEntry { id: string | null; name: string; }
interface FileBrowserProps { onOpenPreview: (fileId: string) => void; }
type SortKey = 'name' | 'modified' | 'size';
type SelectableItem = Target & { starred: boolean };

const sortLabels: Record<SortKey, string> = { name: 'Name', modified: 'Last modified', size: 'Size' };
const listVariants = { hidden: {}, visible: { transition: { staggerChildren: 0.03 } } };
const itemVariants = { hidden: { opacity: 0, y: 4 }, visible: { opacity: 1, y: 0 } };
const viewOptions = [
  { mode: 'list', icon: List, label: 'List view' },
  { mode: 'grid', icon: LayoutGrid, label: 'Grid view' },
] as const;
const DRAG_HOLD_MS = 150;
// Press-and-hold drag is a mouse interaction; on touch it fights with scrolling.
const canDrag = typeof window !== 'undefined' && window.matchMedia('(pointer: fine)').matches;
const keyOf = (type: Target['type'], id: string) => `${type}:${id}`;

export function FileBrowser({ onOpenPreview }: FileBrowserProps) {
  const queryClient = useQueryClient();
  const [breadcrumbs, setBreadcrumbs] = useState<BreadcrumbEntry[]>([{ id: null, name: 'Documents' }]);
  const currentFolderId = breadcrumbs[breadcrumbs.length - 1].id;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [sortKey, setSortKey] = useState<SortKey>('name');
  const [viewMode, setViewMode] = useViewMode();
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkMoveOpen, setBulkMoveOpen] = useState(false);
  const [shareTarget, setShareTarget] = useState<Target | null>(null);
  const [renameTarget, setRenameTarget] = useState<Target | null>(null);
  const [moveTarget, setMoveTarget] = useState<Target | null>(null);
  const [draggedItem, setDraggedItem] = useState<Target | null>(null);
  const [dropTargetId, setDropTargetId] = useState<string | 'root' | undefined>(undefined);
  const [draggableId, setDraggableId] = useState<string | null>(null);
  const holdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { data: folders, isLoading: foldersLoading } = useFolders(currentFolderId);
  const { data: files, isLoading: filesLoading } = useFiles(currentFolderId);
  const createFolder = useCreateFolder(currentFolderId);
  const uploader = useUploadFiles(currentFolderId);
  const drop = useFileDrop((dropped) => void uploader.uploadAll(dropped));
  const toggleStarFolder = useToggleStarFolder(currentFolderId);
  const toggleStarFile = useToggleStarFile(currentFolderId);
  const renameFolder = useRenameFolder(currentFolderId);
  const renameFile = useRenameFile(currentFolderId);
  const moveFolder = useMoveFolder(currentFolderId);
  const moveFile = useMoveFile(currentFolderId);

  const isLoading = foldersLoading || filesLoading;

  const sortedFolders = useMemo(
    () => [...(folders ?? [])].sort((a, b) => (sortKey === 'modified' ? +new Date(b.modifiedAt) - +new Date(a.modifiedAt) : a.name.localeCompare(b.name))),
    [folders, sortKey]
  );
  const sortedFiles = useMemo(
    () => [...(files ?? [])].sort((a, b) => {
      if (sortKey === 'size') return b.size - a.size;
      if (sortKey === 'modified') return +new Date(b.modifiedAt) - +new Date(a.modifiedAt);
      return a.name.localeCompare(b.name);
    }),
    [files, sortKey]
  );
  const itemCount = sortedFolders.length + sortedFiles.length;
  const hasContent = itemCount > 0;
  const framed = viewMode === 'list' || !hasContent;

  // Selection -----------------------------------------------------------------
  const itemIndex = useMemo(() => {
    const index = new Map<string, SelectableItem>();
    for (const f of sortedFolders) index.set(keyOf('folders', f.id), { type: 'folders', id: f.id, name: f.name, starred: f.isStarred });
    for (const f of sortedFiles) index.set(keyOf('files', f.id), { type: 'files', id: f.id, name: f.name, starred: f.isStarred });
    return index;
  }, [sortedFolders, sortedFiles]);
  const selectedItems = [...selected]
    .map((key) => itemIndex.get(key))
    .filter((item): item is SelectableItem => item !== undefined);
  const selectBoxClass = selected.size > 0 ? '' : 'sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100';

  const clearSelection = () => setSelected(new Set());
  const selectAll = () => setSelected(new Set(itemIndex.keys()));
  const toggleSelect = (key: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  // Bulk operations -----------------------------------------------------------
  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ['folders'] }),
      queryClient.invalidateQueries({ queryKey: ['files'] }),
    ]);

  const runBatch = async (items: Target[], op: (item: Target) => Promise<unknown>) => {
    const results = await Promise.allSettled(items.map(op));
    const ok = items.filter((_, i) => results[i].status === 'fulfilled');
    const failure = results.find((r): r is PromiseRejectedResult => r.status === 'rejected');
    const failureMessage = failure
      ? failure.reason instanceof Error
        ? failure.reason.message
        : 'Something went wrong. Please try again.'
      : null;
    return { ok, failureMessage };
  };

  const undoTrash = async (items: Target[]) => {
    await runBatch(items, (i) => (i.type === 'folders' ? foldersApi.restore(i.id) : filesApi.restore(i.id)));
    await refresh();
    toast.success(items.length === 1 ? 'Restored' : `Restored ${items.length} items`);
  };

  const trashItems = async (items: Target[]) => {
    if (items.length === 0) return;
    setBulkBusy(true);
    const { ok, failureMessage } = await runBatch(items, (i) => (i.type === 'folders' ? foldersApi.delete(i.id) : filesApi.delete(i.id)));
    await refresh();
    setBulkBusy(false);
    clearSelection();
    if (failureMessage) toast.error(failureMessage);
    if (ok.length > 0) {
      toast(ok.length === 1 ? `Moved “${ok[0].name}” to Trash` : `Moved ${ok.length} items to Trash`, {
        action: { label: 'Undo', onClick: () => void undoTrash(ok) },
      });
    }
  };

  const starSelected = async () => {
    const makeStarred = !selectedItems.every((i) => i.starred);
    const targets = selectedItems.filter((i) => i.starred !== makeStarred);
    setBulkBusy(true);
    const { ok, failureMessage } = await runBatch(targets, (i) => {
      if (i.type === 'folders') return makeStarred ? foldersApi.star(i.id) : foldersApi.unstar(i.id);
      return makeStarred ? filesApi.star(i.id) : filesApi.unstar(i.id);
    });
    await refresh();
    setBulkBusy(false);
    clearSelection();
    if (failureMessage) toast.error(failureMessage);
    if (ok.length > 0) toast.success(makeStarred ? 'Added to Starred' : 'Removed from Starred');
  };

  const moveSelected = async (targetFolderId: string | null) => {
    setBulkBusy(true);
    const { ok, failureMessage } = await runBatch(selectedItems, (i) =>
      i.type === 'folders' ? foldersApi.move(i.id, targetFolderId) : filesApi.move(i.id, targetFolderId)
    );
    await refresh();
    setBulkBusy(false);
    if (failureMessage) toast.error(failureMessage);
    if (ok.length === 0) return; // keep the dialog open so the user can pick another folder
    toast.success(ok.length === 1 ? 'Moved' : `Moved ${ok.length} items`);
    setBulkMoveOpen(false);
    clearSelection();
  };

  // Keyboard: Esc clears, Ctrl+A selects all, Delete trashes the selection. Ignored while typing or in overlays.
  // Register the listener once; the handler is kept fresh via an effect so it
  // always sees current state without re-subscribing on every render.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target;
      if (target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))) return;
      if (document.querySelector('[role="dialog"], [role="menu"], [role="listbox"]')) return;
      if (e.key === 'Escape' && selected.size > 0) {
        clearSelection();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a' && hasContent) {
        e.preventDefault();
        selectAll();
      } else if (e.key === 'Delete' && selectedItems.length > 0) {
        e.preventDefault();
        void trashItems(selectedItems);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  // Navigation and single-item flows --------------------------------------------
  const navigateInto = (id: string, name: string) => {
    clearSelection();
    setBreadcrumbs((prev) => [...prev, { id, name }]);
  };
  const navigateToBreadcrumb = (index: number) => {
    clearSelection();
    setBreadcrumbs((prev) => prev.slice(0, index + 1));
  };
  const startHold = (id: string) => {
    if (!canDrag) return;
    holdTimerRef.current = setTimeout(() => setDraggableId(id), DRAG_HOLD_MS);
  };
  const cancelHold = () => {
    if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
    holdTimerRef.current = null;
    setDraggableId(null);
  };

  const handleFilesSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files ?? []);
    if (picked.length > 0) void uploader.uploadAll(picked);
    e.target.value = '';
  };

  const handleRename = (newName: string) => {
    if (!renameTarget) return;
    if (renameTarget.type === 'folders') {
      renameFolder.mutate({ id: renameTarget.id, name: newName }, { onSuccess: () => setRenameTarget(null) });
    } else {
      renameFile.mutate({ id: renameTarget.id, name: newName }, { onSuccess: () => setRenameTarget(null) });
    }
  };

  const handleMove = (targetFolderId: string | null) => {
    if (!moveTarget) return;
    if (moveTarget.type === 'folders') {
      moveFolder.mutate({ id: moveTarget.id, newParentFolderId: targetFolderId }, { onSuccess: () => setMoveTarget(null) });
    } else {
      moveFile.mutate({ id: moveTarget.id, newFolderId: targetFolderId }, { onSuccess: () => setMoveTarget(null) });
    }
  };

  // Drag-and-drop: dragged item lives in React state rather than relying on
  // DataTransfer.getData(), which browsers only allow reading on drop, not
  // during dragover — state is what lets us highlight the live drop target.
  const handleDrop = (targetFolderId: string | null) => {
    if (!draggedItem) return;
    if (draggedItem.type === 'folders' && draggedItem.id === targetFolderId) {
      setDraggedItem(null);
      setDropTargetId(undefined);
      return;
    }
    if (draggedItem.type === 'folders') {
      moveFolder.mutate({ id: draggedItem.id, newParentFolderId: targetFolderId });
    } else {
      moveFile.mutate({ id: draggedItem.id, newFolderId: targetFolderId });
    }
    setDraggedItem(null);
    setDropTargetId(undefined);
  };

  const starButton = 'size-11 sm:size-9';

  return (
    <div {...drop.props} className="relative min-h-full">
      {drop.isDragging && <DropOverlay />}
      <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
        {breadcrumbs.map((crumb, index) => {
          const isAncestor = index < breadcrumbs.length - 1;
          const dropKey = crumb.id ?? 'root';
          return (
            <span key={dropKey} className="flex items-center gap-1">
              {index > 0 && <ChevronRight className="size-3.5" />}
              <button
                onClick={() => navigateToBreadcrumb(index)}
                onDragOver={isAncestor ? (e) => { e.preventDefault(); setDropTargetId(dropKey); } : undefined}
                onDragLeave={isAncestor ? () => setDropTargetId((c) => (c === dropKey ? undefined : c)) : undefined}
                onDrop={isAncestor ? (e) => { e.preventDefault(); handleDrop(crumb.id); } : undefined}
                className={`rounded px-1.5 py-1 transition-colors ${
                  dropTargetId === dropKey ? 'bg-primary/10 text-primary ring-1 ring-inset ring-primary' : 'hover:bg-white/5 hover:text-foreground'
                } ${!isAncestor ? 'font-medium text-foreground' : ''}`}
              >
                {crumb.name}
              </button>
            </span>
          );
        })}
      </nav>

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Button onClick={() => fileInputRef.current?.click()} disabled={uploader.isPending}>
          <Upload className="size-4" />
          {uploader.isPending ? 'Uploading...' : 'Upload File'}
        </Button>
        <input ref={fileInputRef} type="file" multiple onChange={handleFilesSelected} className="hidden" />
        <NewFolderDialog
          onCreate={(name, options) => createFolder.mutate(name, options)}
          isPending={createFolder.isPending}
          error={createFolder.error?.message}
        />
      </div>
      <UploadErrors errors={uploader.errors} onDismiss={uploader.clearErrors} />

      <div className="mb-2 flex items-center justify-between gap-3">
        <span className="text-xs text-muted-foreground">
          {isLoading ? '' : `${itemCount} ${itemCount === 1 ? 'item' : 'items'}`}
        </span>
        <div className="flex items-center gap-2">
          <div role="group" aria-label="View" className="inline-flex rounded-lg border border-border bg-muted p-0.5">
            {viewOptions.map(({ mode, icon: Icon, label }) => (
              <button
                key={mode}
                type="button"
                aria-label={label}
                aria-pressed={viewMode === mode}
                onClick={() => setViewMode(mode)}
                className={`flex size-7 items-center justify-center rounded-md transition-colors ${
                  viewMode === mode ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Icon className="size-4" />
              </button>
            ))}
          </div>
          <Select value={sortKey} onValueChange={(value) => setSortKey(value as SortKey)}>
            <SelectTrigger size="sm" className="w-40" aria-label="Sort by">
              <SelectValue>{`Sort: ${sortLabels[sortKey]}`}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="name">Name</SelectItem>
              <SelectItem value="modified">Last modified</SelectItem>
              <SelectItem value="size">Size</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className={framed ? 'overflow-hidden rounded-xl border border-border bg-card/40' : ''}>
        {isLoading && (
          <div className="divide-y divide-border">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-3 px-4 py-3.5">
                <Skeleton className="size-5 shrink-0 rounded" />
                <Skeleton className="h-4 w-2/5" />
              </div>
            ))}
          </div>
        )}
        {!isLoading && !hasContent && (
          <div className="px-6 py-16 text-center">
            <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl bg-primary/10">
              <Folder className="size-7 text-primary" />
            </div>
            <p className="text-sm font-medium">This folder is empty</p>
            <p className="mt-1 text-sm text-muted-foreground">Drag files here, or upload a file or create a folder to get started.</p>
            <Button className="mt-4" onClick={() => fileInputRef.current?.click()}>
              <Upload className="size-4" />
              Upload a file
            </Button>
          </div>
        )}
        {!isLoading && hasContent && viewMode === 'grid' && (
          <ItemGrid
            folders={sortedFolders}
            files={sortedFiles}
            selected={selected}
            selectionActive={selected.size > 0}
            onToggleSelect={toggleSelect}
            onOpenFolder={navigateInto}
            onOpenFile={onOpenPreview}
            onToggleStarFolder={(id, starred) => toggleStarFolder.mutate({ id, starred })}
            onToggleStarFile={(id, starred) => toggleStarFile.mutate({ id, starred })}
            onShare={setShareTarget}
            onRename={setRenameTarget}
            onMove={setMoveTarget}
            onDelete={(target) => void trashItems([target])}
            onDownload={(id, name) => downloadFile(id, name)}
          />
        )}
        {!isLoading && hasContent && viewMode === 'list' && (
          <motion.div className="divide-y divide-border" variants={listVariants} initial="hidden" animate="visible">
            {sortedFolders.map((folder) => {
              const key = keyOf('folders', folder.id);
              const isSelected = selected.has(key);
              return (
                <motion.div key={folder.id} variants={itemVariants}>
                  <div
                    draggable={draggableId === folder.id}
                    onPointerDown={() => startHold(folder.id)}
                    onPointerUp={cancelHold}
                    onPointerLeave={cancelHold}
                    onDragStart={() => setDraggedItem({ type: 'folders', id: folder.id, name: folder.name })}
                    onDragEnd={() => { setDraggedItem(null); setDropTargetId(undefined); cancelHold(); }}
                    onDragOver={(e) => { e.preventDefault(); setDropTargetId(folder.id); }}
                    onDragLeave={() => setDropTargetId((c) => (c === folder.id ? undefined : c))}
                    onDrop={(e) => { e.preventDefault(); handleDrop(folder.id); }}
                    onClick={(e) => { if (e.target === e.currentTarget) navigateInto(folder.id, folder.name); }}
                    className={`group relative flex items-center gap-3 py-1.5 pl-4 pr-2 transition-colors sm:py-2.5 ${
                      draggableId === folder.id ? 'cursor-grab active:cursor-grabbing' : ''
                    } ${
                      dropTargetId === folder.id ? 'bg-primary/10 ring-1 ring-inset ring-primary' : isSelected ? 'bg-primary/5' : 'hover:bg-white/3'
                    } ${draggedItem?.id === folder.id ? 'opacity-40' : ''}`}
                  >
                    <span className="absolute inset-y-0 left-0 w-0.5 bg-primary opacity-0 transition-opacity group-hover:opacity-100" />
                    <SelectBox checked={isSelected} onChange={() => toggleSelect(key)} label={`Select ${folder.name}`} className={selectBoxClass} />
                    <button onClick={() => navigateInto(folder.id, folder.name)} className={`flex min-h-11 min-w-0 flex-1 items-center gap-3 text-left ${draggableId === folder.id ? 'cursor-grab active:cursor-grabbing' : ''}`}>
                      <Folder className="size-5 shrink-0 text-primary/80" />
                      <span className="truncate">{folder.name}</span>
                    </button>
                    {folder.isShared && <span className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">Shared</span>}
                    <Button
                      variant="ghost"
                      size="icon"
                      className={starButton}
                      aria-label={folder.isStarred ? `Remove star from ${folder.name}` : `Star ${folder.name}`}
                      aria-pressed={folder.isStarred}
                      onClick={() => toggleStarFolder.mutate({ id: folder.id, starred: folder.isStarred })}
                    >
                      <Star className={`size-4 ${folder.isStarred ? 'fill-primary text-primary' : 'text-muted-foreground'}`} />
                    </Button>
                    <RowActions
                      onShare={() => setShareTarget({ type: 'folders', id: folder.id, name: folder.name })}
                      onRename={() => setRenameTarget({ type: 'folders', id: folder.id, name: folder.name })}
                      onMove={() => setMoveTarget({ type: 'folders', id: folder.id, name: folder.name })}
                      onDelete={() => void trashItems([{ type: 'folders', id: folder.id, name: folder.name }])}
                    />
                  </div>
                </motion.div>
              );
            })}
            {sortedFiles.map((file) => {
              const key = keyOf('files', file.id);
              const isSelected = selected.has(key);
              return (
                <motion.div key={file.id} variants={itemVariants}>
                  <div
                    draggable={draggableId === file.id}
                    onPointerDown={() => startHold(file.id)}
                    onPointerUp={cancelHold}
                    onPointerLeave={cancelHold}
                    onDragStart={() => setDraggedItem({ type: 'files', id: file.id, name: file.name })}
                    onDragEnd={() => { setDraggedItem(null); setDropTargetId(undefined); cancelHold(); }}
                    onClick={(e) => { if (e.target === e.currentTarget) onOpenPreview(file.id); }}
                    className={`group relative flex items-center gap-3 py-1.5 pl-4 pr-2 transition-colors sm:py-2.5 ${
                      isSelected ? 'bg-primary/5' : 'hover:bg-white/3'
                    } ${draggableId === file.id ? 'cursor-grab active:cursor-grabbing' : ''} ${draggedItem?.id === file.id ? 'opacity-40' : ''}`}
                  >
                    <span className="absolute inset-y-0 left-0 w-0.5 bg-primary opacity-0 transition-opacity group-hover:opacity-100" />
                    <SelectBox checked={isSelected} onChange={() => toggleSelect(key)} label={`Select ${file.name}`} className={selectBoxClass} />
                    <FileTypeIcon name={file.name} className="size-5 shrink-0" />
                    <button onClick={() => onOpenPreview(file.id)} className={`min-h-11 min-w-0 flex-1 text-left ${draggableId === file.id ? 'cursor-grab active:cursor-grabbing' : ''}`}>
                      <span className="block truncate text-sm">{file.name}</span>
                      <span className="block text-xs text-muted-foreground sm:hidden">{formatBytes(file.size)}</span>
                    </button>
                    {file.isShared && <span className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">Shared</span>}
                    <span className="hidden shrink-0 text-xs text-muted-foreground sm:inline">{formatBytes(file.size)}</span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className={starButton}
                      aria-label={file.isStarred ? `Remove star from ${file.name}` : `Star ${file.name}`}
                      aria-pressed={file.isStarred}
                      onClick={() => toggleStarFile.mutate({ id: file.id, starred: file.isStarred })}
                    >
                      <Star className={`size-4 ${file.isStarred ? 'fill-primary text-primary' : 'text-muted-foreground'}`} />
                    </Button>
                    <RowActions
                      onShare={() => setShareTarget({ type: 'files', id: file.id, name: file.name })}
                      onRename={() => setRenameTarget({ type: 'files', id: file.id, name: file.name })}
                      onMove={() => setMoveTarget({ type: 'files', id: file.id, name: file.name })}
                      onDelete={() => void trashItems([{ type: 'files', id: file.id, name: file.name }])}
                      onDownload={() => downloadFile(file.id, file.name)}
                    />
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        )}
      </div>

      <AnimatePresence>
        {selectedItems.length > 0 && (
          <BulkActionBar
            count={selectedItems.length}
            allStarred={selectedItems.every((i) => i.starred)}
            busy={bulkBusy}
            onClear={clearSelection}
            onStar={() => void starSelected()}
            onMove={() => setBulkMoveOpen(true)}
            onDelete={() => void trashItems(selectedItems)}
          />
        )}
      </AnimatePresence>

      {shareTarget && (
        <ShareDialog open onOpenChange={(open) => !open && setShareTarget(null)} resourceType={shareTarget.type} resourceId={shareTarget.id} resourceName={shareTarget.name} />
      )}
      {renameTarget && (
        <RenameDialog
          open
          onOpenChange={(open) => !open && setRenameTarget(null)}
          currentName={renameTarget.name}
          resourceType={renameTarget.type}
          onRename={handleRename}
          isPending={renameFolder.isPending || renameFile.isPending}
          error={renameFolder.error?.message || renameFile.error?.message}
        />
      )}
      {moveTarget && (
        <MoveDialog
          open
          onOpenChange={(open) => !open && setMoveTarget(null)}
          itemName={moveTarget.name}
          currentFolderId={currentFolderId}
          excludeFolderId={moveTarget.type === 'folders' ? moveTarget.id : undefined}
          onMove={handleMove}
          isPending={moveFolder.isPending || moveFile.isPending}
        />
      )}
      {bulkMoveOpen && (
        <MoveDialog
          open
          onOpenChange={(open) => !open && setBulkMoveOpen(false)}
          itemName={`${selectedItems.length} items`}
          currentFolderId={currentFolderId}
          excludeFolderId={selectedItems.length === 1 && selectedItems[0].type === 'folders' ? selectedItems[0].id : undefined}
          onMove={(target) => void moveSelected(target)}
          isPending={bulkBusy}
        />
      )}
    </div>
  );
}