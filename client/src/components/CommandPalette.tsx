import { useEffect, useMemo, useState } from 'react';
import { Clock, FolderOpen, Gauge, Home, Search, Settings, Star, Trash2, Users } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { FileTypeIcon } from '@/components/FileTypeIcon';
import type { View } from '@/components/Sidebar';
import { useSearch } from '@/features/search/useSearch';
import { formatBytes } from '@/lib/formatBytes';
import { cn } from '@/lib/utils';

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onNavigate: (view: View) => void;
  onOpenPreview: (fileId: string) => void;
  onOpenSettings: () => void;
  onSearch: (query: string) => void;
}

interface PaletteItem {
  id: string;
  section: string;
  label: string;
  hint?: string;
  icon?: LucideIcon;
  fileName?: string;
  run: () => void;
}

const navCommands: { view: View; label: string; icon: LucideIcon }[] = [
  { view: 'home', label: 'Home', icon: Home },
  { view: 'my-drive', label: 'Documents', icon: FolderOpen },
  { view: 'shared', label: 'Shared with me', icon: Users },
  { view: 'recent', label: 'Recent activity', icon: Clock },
  { view: 'starred', label: 'Starred', icon: Star },
  { view: 'insights', label: 'Insights', icon: Gauge },
  { view: 'trash', label: 'Trash', icon: Trash2 },
];

export function CommandPalette({ open, onOpenChange, onNavigate, onOpenPreview, onOpenSettings, onSearch }: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const { data: results } = useSearch(query);

  // Reset the query/selection when the palette reopens. Adjusting state during
  // render is the recommended alternative to a prop-watching effect.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setQuery('');
      setActive(0);
    }
  }

  const items = useMemo<PaletteItem[]>(() => {
    const q = query.trim();
    const needle = q.toLowerCase();
    const list: PaletteItem[] = [];

    // The search hook is debounced, so also filter locally to drop stale matches while typing.
    const fileMatches = (results ?? [])
      .filter((r) => r.type === 'File' && r.name.toLowerCase().includes(needle))
      .slice(0, 6);
    for (const file of fileMatches) {
      list.push({
        id: `file:${file.id}`,
        section: 'Files',
        label: file.name,
        hint: file.size === null ? undefined : formatBytes(file.size),
        fileName: file.name,
        run: () => onOpenPreview(file.id),
      });
    }
    for (const command of navCommands) {
      if (!needle || command.label.toLowerCase().includes(needle)) {
        list.push({ id: `nav:${command.view}`, section: 'Go to', label: command.label, icon: command.icon, run: () => onNavigate(command.view) });
      }
    }
    if (!needle || 'settings'.includes(needle) || 'account'.includes(needle)) {
      list.push({ id: 'nav:settings', section: 'Go to', label: 'Account settings', icon: Settings, run: onOpenSettings });
    }
    if (q) {
      list.push({ id: 'search:all', section: 'Search', label: `Search all files for “${q}”`, icon: Search, run: () => onSearch(q) });
    }
    return list;
  }, [query, results, onNavigate, onOpenPreview, onOpenSettings, onSearch]);

  const activeIndex = Math.min(active, Math.max(items.length - 1, 0));

  useEffect(() => {
    document.getElementById(`palette-item-${activeIndex}`)?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  const runItem = (item: PaletteItem) => {
    onOpenChange(false);
    item.run();
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive(Math.min(activeIndex + 1, items.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive(Math.max(activeIndex - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (e.repeat) return;
      const item = items[activeIndex];
      if (item) runItem(item);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        // Without a trigger, Base UI would hand focus back to whatever was focused before (often the theme button).
        finalFocus={() => document.getElementById('app-main')}
        className="top-[18%] translate-y-0 gap-0 overflow-hidden p-0 sm:max-w-xl"
      >
        <DialogTitle className="sr-only">Command palette</DialogTitle>
        <div className="flex items-center gap-3 border-b border-border px-4">
          <Search className="size-4 shrink-0 text-muted-foreground" />
          <input
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={onKeyDown}
            placeholder="Search files or jump to…"
            aria-label="Command palette search"
            className="h-12 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
          <kbd className="rounded border border-border px-1.5 py-0.5 text-[10px] text-muted-foreground">Esc</kbd>
        </div>
        <div role="listbox" className="max-h-80 overflow-y-auto p-2">
          {items.length === 0 && <p className="px-3 py-8 text-center text-sm text-muted-foreground">No matches.</p>}
          {items.map((item, index) => {
            const Icon = item.icon;
            return (
              <div key={item.id}>
                {(index === 0 || items[index - 1].section !== item.section) && (
                  <div className="px-3 pb-1 pt-2 text-xs font-medium text-muted-foreground">{item.section}</div>
                )}
                <button
                  id={`palette-item-${index}`}
                  type="button"
                  role="option"
                  aria-selected={index === activeIndex}
                  onMouseMove={() => setActive(index)}
                  onClick={() => runItem(item)}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm',
                    index === activeIndex ? 'bg-primary/10 text-foreground' : 'text-muted-foreground'
                  )}
                >
                  {item.fileName ? (
                    <FileTypeIcon name={item.fileName} className="size-4 shrink-0" />
                  ) : Icon ? (
                    <Icon className="size-4 shrink-0" />
                  ) : null}
                  <span className="min-w-0 flex-1 truncate">{item.label}</span>
                  {item.hint && <span className="shrink-0 text-xs text-muted-foreground">{item.hint}</span>}
                </button>
              </div>
            );
          })}
        </div>
        <div className="flex items-center gap-4 border-t border-border px-4 py-2 text-[11px] text-muted-foreground">
          <span>↑↓ navigate</span>
          <span>↵ open</span>
          <span className="ml-auto">Ctrl K to toggle</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}