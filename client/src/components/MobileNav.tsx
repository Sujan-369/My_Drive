import { Menu } from 'lucide-react';
import { navItems, type View } from '@/lib/navigation';
import { cn } from '@/lib/utils';

const quick = navItems.filter((item) => ['home', 'my-drive', 'shared', 'starred'].includes(item.view));

interface MobileNavProps {
  activeView: View;
  onNavigate: (view: View) => void;
  onOpenMenu: () => void;
}

export function MobileNav({ activeView, onNavigate, onOpenMenu }: MobileNavProps) {
  const item = 'flex flex-1 flex-col items-center gap-1 py-2 text-[11px] transition-colors';
  return (
    <nav aria-label="Quick navigation" className="fixed inset-x-0 bottom-0 z-30 flex border-t border-border bg-background pb-[env(safe-area-inset-bottom)] md:hidden">
      {quick.map((nav) => (
        <button
          key={nav.view}
          onClick={() => onNavigate(nav.view)}
          aria-current={nav.view === activeView ? 'page' : undefined}
          className={cn(item, nav.view === activeView ? 'font-medium text-primary' : 'text-muted-foreground')}
        >
          <nav.icon className="size-5" />
          {nav.label === 'Shared with me' ? 'Shared' : nav.label}
        </button>
      ))}
      <button onClick={onOpenMenu} className={cn(item, 'text-muted-foreground')}>
        <Menu className="size-5" />
        More
      </button>
    </nav>
  );
}