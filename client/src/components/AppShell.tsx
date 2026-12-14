import type { ReactNode } from 'react';
import { Search } from 'lucide-react';
import { Wordmark } from '@/components/Logo';
import { ThemeToggle, UserMenu } from '@/components/HeaderControls';

interface AppShellProps {
  user: { name: string; email: string; pictureUrl: string | null };
  onOpenPalette: () => void;
  onOpenSettings: () => void;
  onSignOut: () => void;
  children: ReactNode;
}

export function AppShell({ user, onOpenPalette, onOpenSettings, onSignOut, children }: AppShellProps) {
  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <header className="shrink-0 border-b border-border bg-background">
        <div className="flex h-14 items-center gap-3 px-3 sm:px-5">
          <Wordmark className="shrink-0" />
          <button
            type="button"
            onClick={onOpenPalette}
            aria-label="Search files and folders"
            className="mx-auto flex h-9 w-full max-w-md items-center gap-2 rounded-lg border border-input bg-card px-3 text-sm text-muted-foreground transition-colors hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Search className="size-4 shrink-0" />
            <span className="flex-1 truncate text-left">Search files and folders…</span>
            <kbd className="hidden rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] font-medium md:block">Ctrl K</kbd>
          </button>
          <div className="flex shrink-0 items-center gap-1">
            <ThemeToggle />
            <UserMenu name={user.name} email={user.email} pictureUrl={user.pictureUrl} onOpenSettings={onOpenSettings} onSignOut={onSignOut} />
          </div>
        </div>
      </header>
      <div className="flex min-h-0 flex-1 overflow-hidden">{children}</div>
    </div>
  );
}