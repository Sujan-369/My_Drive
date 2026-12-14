import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import { Wordmark } from '@/components/Logo';
import { Skeleton } from '@/components/ui/skeleton';
import { useStorageUsage } from '@/features/organization/useOrganization';
import { formatBytes } from '@/lib/formatBytes';
import { navItems, type View } from '@/lib/navigation';
import { prefetchView } from '@/lib/prefetch';
import { cn } from '@/lib/utils';

export type { View } from '@/lib/navigation';

const COLLAPSE_KEY = 'sanchay:sidebar-collapsed';

interface SidebarProps {
  activeView: View;
  onNavigate: (view: View) => void;
  isMobileOpen: boolean;
  onMobileClose: () => void;
}

export function Sidebar({ activeView, onNavigate, isMobileOpen, onMobileClose }: SidebarProps) {
  const queryClient = useQueryClient();
  const { data: usage } = useStorageUsage();
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(COLLAPSE_KEY) === '1';
    } catch {
      return false;
    }
  });

  const toggleCollapsed = () =>
    setCollapsed((current) => {
      const next = !current;
      try {
        localStorage.setItem(COLLAPSE_KEY, next ? '1' : '0');
      } catch {
        // Storage can be unavailable; the choice just won't persist.
      }
      return next;
    });

  const used = usage?.totalBytes ?? 0;
  const limit = usage?.limitBytes ?? 0;
  const percent = limit > 0 ? Math.min(100, (used / limit) * 100) : 0;
  const nearLimit = percent >= 90;
  const usageText = usage ? `${formatBytes(used)} of ${formatBytes(limit)} used` : 'Storage';

  const handleNavigate = (view: View) => {
    onNavigate(view);
    onMobileClose();
  };

  return (
    <>
      {isMobileOpen && <div className="fixed inset-0 z-40 bg-black/50 md:hidden" onClick={onMobileClose} aria-hidden="true" />}

      <nav
        aria-label="Primary"
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar px-3 py-3 transition-[transform,visibility,width] duration-200 md:static md:z-auto md:translate-x-0',
          collapsed ? 'md:w-[72px] md:px-3' : 'md:w-60',
          isMobileOpen ? 'translate-x-0' : 'invisible -translate-x-full md:visible'
        )}
      >
        <div className="mb-4 flex items-center justify-between px-1 md:hidden">
          <Wordmark />
          <button onClick={onMobileClose} aria-label="Close navigation menu" className="-mr-1 flex size-10 items-center justify-center rounded-md hover:bg-foreground/5">
            <X className="size-5" />
          </button>
        </div>

        <div className={cn('mb-3 hidden items-center md:flex', collapsed ? 'justify-center' : 'justify-between pl-3')}>
          {!collapsed && <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Workspace</span>}
          <button
            onClick={toggleCollapsed}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!collapsed}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-foreground/5 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {collapsed ? <PanelLeftOpen className="size-5" /> : <PanelLeftClose className="size-5" />}
          </button>
        </div>

        {navItems.map((item) => {
          const isActive = item.view === activeView;
          return (
            <button
              key={item.view}
              onClick={() => handleNavigate(item.view)}
              onPointerEnter={() => prefetchView(queryClient, item.view)}
              onFocus={() => prefetchView(queryClient, item.view)}
              aria-current={isActive ? 'page' : undefined}
              aria-label={item.label}
              title={collapsed ? item.label : undefined}
              className={cn(
                'relative mb-1 flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors md:py-2',
                collapsed && 'md:mx-auto md:size-11 md:justify-center md:p-0',
                isActive ? 'bg-primary/10 font-medium text-primary' : 'text-muted-foreground hover:bg-foreground/5 hover:text-foreground'
              )}
            >
              {isActive && !collapsed && <span className="absolute left-0 top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-full bg-primary" />}
              <item.icon className={cn('shrink-0', collapsed ? 'size-[18px] md:size-5' : 'size-[18px]')} />
              <span className={cn('flex-1 text-left', collapsed && 'md:hidden')}>{item.label}</span>
            </button>
          );
        })}

        <div className="mt-auto pt-4">
          <div className={cn('rounded-lg border border-border bg-card p-3', collapsed && 'md:hidden')}>
            <div className="mb-2 text-xs text-muted-foreground">Storage</div>
            <div
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(percent)}
              aria-label="Storage used"
              className="h-1.5 overflow-hidden rounded-full bg-muted"
            >
              <div
                className={cn('h-full rounded-full transition-[width] duration-500', nearLimit ? 'bg-destructive' : 'bg-primary')}
                style={{ width: `${used > 0 ? Math.max(percent, 2) : 0}%` }}
              />
            </div>
            {usage ? (
              <p className={cn('mt-2 text-xs tabular-nums', nearLimit ? 'text-destructive' : 'text-muted-foreground')}>{usageText}</p>
            ) : (
              <Skeleton className="mt-2 h-3 w-28" />
            )}
          </div>
          {collapsed && (
            <div className="hidden justify-center md:flex" title={usageText}>
              <div className="h-1 w-8 overflow-hidden rounded-full bg-muted">
                <div
                  className={cn('h-full rounded-full', nearLimit ? 'bg-destructive' : 'bg-primary')}
                  style={{ width: `${used > 0 ? Math.max(percent, 8) : 0}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </nav>
    </>
  );
}