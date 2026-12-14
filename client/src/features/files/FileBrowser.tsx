import { useEffect, useMemo, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ChevronRight, Folder, Upload } from 'lucide-react';
import { useFolders, useCreateFolder, useToggleStarFolder, useRenameFolder, useMoveFolder } from '../folders/useFolders';
import { foldersApi } from '../folders/foldersApi';
import { useFiles, useUploadFiles, useToggleStarFile, useRenameFile, useMoveFile } from './useFiles';
import { filesApi } from './filesApi';
import { useFileDrop } from './useFileDrop';
import { useViewMode } from './useViewMode';
import { itemKey, useItemDrag } from './useItemDrag';
import { DropOverlay } from './DropOverlay';
import { UploadErrors } from './UploadErrors';
import { ItemGrid } from './ItemGrid';
import { BulkActionBar } from './BulkActionBar';
import { SelectBox } from './SelectBox';
import { RowActions } from './RowActions';
import { SharedBadge, StarButton } from './ItemBits';
import type { Target } from './types';
import { Button } from '@/components/ui/button';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { EmptyState } from '@/components/EmptyState';
import { FileTypeIcon } from '@/components/FileTypeIcon';
import { PageHeader } from '@/components/PageHeader';
import { GridSkeleton, TableSkeleton } from '@/components/skeletons';
import { ViewToggle } from '@/components/ViewToggle';
import { NewFolderDialog } from '../folders/NewFolderDialog';
import { RenameDialog } from '../folders/RenameDialog';
import { MoveDialog } from '../folders/MoveDialog';
import { ShareDialog } from '../sharing/ShareDialog';
import { downloadFile } from '@/lib/downloadFile';
import { formatModified } from '@/lib/format';
import { formatBytes } from '@/lib/formatBytes';
import { prefetchFolder } from '@/lib/prefetch';
import { cn } from '@/lib/utils';

interface BreadcrumbEntry { id: string | null; name: string; }
interface FileBrowserProps { onOpenPreview: (fileId: string) => void; active: boolean; }
type SortKey = 'name' | 'modified' | 'size';
type SelectableItem = Target & { starred: boolean };

const sortLabels: Record<SortKey, string> = { name: 'Name', modified: 'Last modified', size: 'Size' };
const rowClass = 'group transition-colors';
const th = 'py-2.5 text-left text-xs font-medium text-muted-foreground';

export function FileBrowser({ onOpenPreview, active }: FileBrowserProps) {
  const queryClient = useQueryClient();
  const [breadcrumbs, setBreadcrumbs] = useState<BreadcrumbEntry[]>([{ id: null, name: 'Documents' }]);
  const current = breadcrumbs[breadcrumbs.length - 1];
  const currentFolderId = current.id;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [sortKey, setSortKey] = useState<SortKey>('name');
  const [viewMode, setViewMode] = useViewMode('files');
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [busy, setBusy] = useState(false);
  const [bulkMoveOpen, setBulkMoveOpen] = useState(false);
  const [shareTarget, setShareTarget] = useState<Target | null>(null);
  const [renameTarget, setRenameTarget] = useState<Target | null>(null);
  const [moveTarget, setMoveTarget] = useState<Target | null>(null);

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

  // Selection -----------------------------------------------------------------
  const itemIndex = useMemo(() => {
    const index = new Map<string, SelectableItem>();
    for (const f of sortedFolders) index.set(itemKey({ type: 'folders', id: f.id }), { type: 'folders', id: f.id, name: f.name, starred: f.isStarred });
    for (const f of sortedFiles) index.set(itemKey({ type: 'files', id: f.id }), { type: 'files', id: f.id, name: f.name, starred: f.isStarred });
    return index;
  }, [sortedFolders, sortedFiles]);
  const selectedItems = [...selected].map((key) => itemIndex.get(key)).filter((item): item is SelectableItem => item !== undefined);
  const allSelected = hasContent && selectedItems.length === itemCount;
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

  // Batch operations (bulk bar, keyboard, drag and drop) ------------------------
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
      ? failure.reason instanceof Error ? failure.reason.message : 'Something went wrong. Please try again.'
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
    setBusy(true);
    const { ok, failureMessage } = await runBatch(items, (i) => (i.type === 'folders' ? foldersApi.delete(i.id) : filesApi.delete(i.id)));
    await refresh();
    setBusy(false);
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
    setBusy(true);
    const { ok, failureMessage } = await runBatch(targets, (i) => {
      if (i.type === 'folders') return makeStarred ? foldersApi.star(i.id) : foldersApi.unstar(i.id);
      return makeStarred ? filesApi.star(i.id) : filesApi.unstar(i.id);
    });
    await refresh();
    setBusy(false);
    clearSelection();
    if (failureMessage) toast.error(failureMessage);
    if (ok.length > 0) toast.success(makeStarred ? 'Added to Starred' : 'Removed from Starred');
  };

  /** Returns how many items actually moved. */
  const moveItems = async (items: Target[], targetFolderId: string | null) => {
    setBusy(true);
    const { ok, failureMessage } = await runBatch(items, (i) =>
      i.type === 'folders' ? foldersApi.move(i.id, targetFolderId) : filesApi.move(i.id, targetFolderId)
    );
    await refresh();
    setBusy(false);
    if (failureMessage) toast.error(failureMessage);
    if (ok.length > 0) toast.success(ok.length === 1 ? 'Moved' : `Moved ${ok.length} items`);
    return ok.length;
  };

  // Drag and drop: one hook serves rows, tiles and breadcrumbs, and carries the whole selection.
  const drag = useItemDrag({
    getDragItems: (item) => (selected.has(itemKey(item)) ? selectedItems : [item]),
    onDropOnFolder: (items, folderId) => {
      void moveItems(items, folderId).then((moved) => {
        if (moved > 0) clearSelection();
      });
    },
  });

  // Keyboard: Esc clears, Ctrl+A selects all, Delete trashes the selection. Only while this view is on screen.
  const keyHandler = useRef<(e: KeyboardEvent) => void>(() => {});
  keyHandler.current = (e) => {
    if (!active) return;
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
  useEffect(() => {
    const listener = (e: KeyboardEvent) => keyHandler.current(e);
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, []);

  // Navigation and single-item flows --------------------------------------------
  const navigateInto = (id: string, name: string) => {
    clearSelection();
    setBreadcrumbs((prev) => [...prev, { id, name }]);
  };
  const navigateToBreadcrumb = (index: number) => {
    clearSelection();
    setBreadcrumbs((prev) => prev.slice(0, index + 1));
  };
  const hoverFolder = (id: string) => prefetchFolder(queryClient, id);

  const handleFilesSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files ?? []);
    if (picked.length > 0) void uploader.uploadAll(picked);
    e.target.value = '';
  };

  const handleRename = (newName: string) => {
    if (!renameTarget) return;
    const options = { onSuccess: () => setRenameTarget(null) };
    if (renameTarget.type === 'folders') renameFolder.mutate({ id: renameTarget.id, name: newName }, options);
    else renameFile.mutate({ id: renameTarget.id, name: newName }, options);
  };

  const handleMove = (targetFolderId: string | null) => {
    if (!moveTarget) return;
    const options = { onSuccess: () => setMoveTarget(null) };
    if (moveTarget.type === 'folders') moveFolder.mutate({ id: moveTarget.id, newParentFolderId: targetFolderId }, options);
    else moveFile.mutate({ id: moveTarget.id, newFolderId: targetFolderId }, options);
  };

  const openPicker = () => fileInputRef.current?.click();

  return (
    <div {...drop.props} className="relative min-h-full">
      {drop.isDragging && <DropOverlay />}

      {breadcrumbs.length > 1 && (
        <nav aria-label="Breadcrumb" className="mb-3 flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
          {breadcrumbs.map((crumb, index) => {
            const isAncestor = index < breadcrumbs.length - 1;
            const dropKey = crumb.id ?? 'root';
            return (
              <span key={dropKey} className="flex items-center gap-1">
                {index > 0 && <ChevronRight className="size-3.5" />}
                <button
                  onClick={() => navigateToBreadcrumb(index)}
                  {...(isAncestor ? drag.dropProps(crumb.id, dropKey) : {})}
                  className={cn(
                    'rounded px-1.5 py-1 transition-colors',
                    drag.dropTarget === dropKey ? 'bg-primary/10 text-primary ring-1 ring-inset ring-primary' : 'hover:bg-foreground/5 hover:text-foreground',
                    !isAncestor && 'font-medium text-foreground'
                  )}
                >
                  {crumb.name}
                </button>
              </span>
            );
          })}
        </nav>
      )}

      <PageHeader
        title={current.name}
        description={isLoading ? undefined : `${itemCount} ${itemCount === 1 ? 'item' : 'items'}`}
        actions={
          <>
            <NewFolderDialog onCreate={(name, options) => createFolder.mutate(name, options)} isPending={createFolder.isPending} error={createFolder.error?.message} />
            <Button onClick={openPicker} disabled={uploader.isPending}>
              <Upload className="size-4" />
              {uploader.isPending ? 'Uploading…' : 'Upload'}
            </Button>
            <input ref={fileInputRef} type="file" multiple onChange={handleFilesSelected} className="hidden" />
          </>
        }
      />
      <UploadErrors errors={uploader.errors} onDismiss={uploader.clearErrors} />

      <div className="mb-3 flex items-center justify-end gap-2">
        <ViewToggle value={viewMode} onChange={setViewMode} />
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

      {isLoading ? (
        viewMode === 'grid' ? <GridSkeleton /> : <TableSkeleton />
      ) : !hasContent ? (
        <div className="py-4">
          <EmptyState
            variant="folder"
            title="This folder is empty"
            description="Drag files here, or upload a file or create a folder to get started."
            action={<Button onClick={openPicker}><Upload className="size-4" />Upload a file</Button>}
          />
        </div>
      ) : viewMode === 'grid' ? (
        <ItemGrid
          folders={sortedFolders}
          files={sortedFiles}
          selected={selected}
          selectionActive={selected.size > 0}
          draggedKeys={drag.draggedKeys}
          dropTarget={drag.dropTarget}
          dragProps={drag.dragProps}
          dropProps={drag.dropProps}
          onToggleSelect={toggleSelect}
          onOpenFolder={navigateInto}
          onHoverFolder={hoverFolder}
          onOpenFile={onOpenPreview}
          onToggleStarFolder={(id, starred) => toggleStarFolder.mutate({ id, starred })}
          onToggleStarFile={(id, starred) => toggleStarFile.mutate({ id, starred })}
          onShare={setShareTarget}
          onRename={setRenameTarget}
          onMove={setMoveTarget}
          onDelete={(target) => void trashItems([target])}
          onDownload={(id, name) => downloadFile(id, name)}
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <table className="w-full table-fixed text-sm">
            <colgroup>
              <col className="w-10" />
              <col />
              <col className="hidden w-36 md:table-column" />
              <col className="hidden w-24 sm:table-column" />
              <col className="hidden w-28 lg:table-column" />
              <col className="w-24" />
            </colgroup>
            <thead>
              <tr className="border-b border-border">
                <th scope="col" className={cn(th, 'pl-3')}>
                  <SelectBox checked={allSelected} onChange={() => (allSelected ? clearSelection() : selectAll())} label="Select all" />
                </th>
                <th scope="col" className={th}>Name</th>
                <th scope="col" className={cn(th, 'hidden md:table-cell')}>Modified</th>
                <th scope="col" className={cn(th, 'hidden pr-4 text-right sm:table-cell')}>Size</th>
                <th scope="col" className={cn(th, 'hidden lg:table-cell')}>Owner</th>
                <th scope="col" className={th}><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {sortedFolders.map((folder) => {
                const target: Target = { type: 'folders', id: folder.id, name: folder.name };
                const key = itemKey(target);
                const isSelected = selected.has(key);
                return (
                  <tr
                    key={folder.id}
                    {...drag.dragProps(target)}
                    {...drag.dropProps(folder.id, folder.id)}
                    className={cn(rowClass, drag.dropTarget === folder.id ? 'bg-primary/15' : isSelected ? 'bg-primary/5' : 'hover:bg-foreground/5', drag.draggedKeys.has(key) && 'opacity-40')}
                  >
                    <td className="pl-3"><SelectBox checked={isSelected} onChange={() => toggleSelect(key)} label={`Select ${folder.name}`} className={selectBoxClass} /></td>
                    <td className="overflow-hidden py-0.5 pr-3">
                      <button
                        type="button"
                        onClick={() => navigateInto(folder.id, folder.name)}
                        onPointerEnter={() => hoverFolder(folder.id)} 
                        title={folder.name}
                        className="flex min-h-11 w-full min-w-0 items-center gap-3 text-left"
                      >
                        <Folder className="size-5 shrink-0 text-primary/80" />
                        <span className="truncate font-medium">{folder.name}</span>
                        {folder.isShared && <SharedBadge />}
                      </button>
                    </td>
                    <td className="hidden text-muted-foreground md:table-cell">{formatModified(folder.modifiedAt)}</td>
                    <td className="hidden pr-4 text-right tabular-nums text-muted-foreground sm:table-cell">—</td>
                    <td className="hidden text-muted-foreground lg:table-cell">You</td>
                    <td className="pr-1">
                      <div className="flex items-center justify-end">
                        <StarButton starred={folder.isStarred} name={folder.name} onClick={() => toggleStarFolder.mutate({ id: folder.id, starred: folder.isStarred })} />
                        <RowActions
                          onShare={() => setShareTarget(target)}
                          onRename={() => setRenameTarget(target)}
                          onMove={() => setMoveTarget(target)}
                          onDelete={() => void trashItems([target])}
                        />
                      </div>
                    </td>
                  </tr>
                );
              })}
              {sortedFiles.map((file) => {
                const target: Target = { type: 'files', id: file.id, name: file.name };
                const key = itemKey(target);
                const isSelected = selected.has(key);
                return (
                  <tr
                    key={file.id}
                    {...drag.dragProps(target)}
                    className={cn(rowClass, isSelected ? 'bg-primary/5' : 'hover:bg-foreground/5', drag.draggedKeys.has(key) && 'opacity-40')}
                  >
                    <td className="pl-3"><SelectBox checked={isSelected} onChange={() => toggleSelect(key)} label={`Select ${file.name}`} className={selectBoxClass} /></td>
                    <td className="overflow-hidden py-0.5 pr-3">
                      <button type="button" title={file.name} onClick={() => onOpenPreview(file.id)} className="flex min-h-11 w-full min-w-0 items-center gap-3 text-left">
                        <FileTypeIcon name={file.name} className="size-5 shrink-0" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate">{file.name}</span>
                          <span className="block text-xs tabular-nums text-muted-foreground sm:hidden">{formatBytes(file.size)}</span>
                        </span>
                        {file.isShared && <SharedBadge />}
                      </button>
                    </td>
                    <td className="hidden text-muted-foreground md:table-cell">{formatModified(file.modifiedAt)}</td>
                    <td className="hidden pr-4 text-right tabular-nums text-muted-foreground sm:table-cell">{formatBytes(file.size)}</td>
                    <td className="hidden text-muted-foreground lg:table-cell">You</td>
                    <td className="pr-1">
                      <div className="flex items-center justify-end">
                        <StarButton starred={file.isStarred} name={file.name} onClick={() => toggleStarFile.mutate({ id: file.id, starred: file.isStarred })} />
                        <RowActions
                          onShare={() => setShareTarget(target)}
                          onRename={() => setRenameTarget(target)}
                          onMove={() => setMoveTarget(target)}
                          onDelete={() => void trashItems([target])}
                          onDownload={() => downloadFile(file.id, file.name)}
                        />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {selectedItems.length > 0 && (
        <BulkActionBar
          count={selectedItems.length}
          allStarred={selectedItems.every((i) => i.starred)}
          busy={busy}
          onClear={clearSelection}
          onStar={() => void starSelected()}
          onMove={() => setBulkMoveOpen(true)}
          onDelete={() => void trashItems(selectedItems)}
        />
      )}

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
          onMove={(targetId) => {
            void moveItems(selectedItems, targetId).then((moved) => {
              if (moved > 0) {
                setBulkMoveOpen(false);
                clearSelection();
              }
            });
          }}
          isPending={busy}
        />
      )}
    </div>
  );
}