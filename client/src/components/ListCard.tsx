import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function ListCard({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('divide-y divide-border overflow-hidden rounded-xl border border-border bg-card', className)}>{children}</div>;
}

interface ListRowProps {
  icon: ReactNode;
  name: ReactNode;
  onOpen?: () => void;
  trailing?: ReactNode;
}

export function ListRow({ icon, name, onOpen, trailing }: ListRowProps) {
  return (
    <div className="cv-row flex items-center gap-3 px-4 py-2 transition-colors hover:bg-foreground/5">
      <span className="shrink-0">{icon}</span>
      {onOpen ? (
        <button type="button" onClick={onOpen} className="min-h-10 min-w-0 flex-1 truncate text-left text-sm">{name}</button>
      ) : (
        <span className="min-w-0 flex-1 truncate text-sm">{name}</span>
      )}
      {trailing && <div className="flex shrink-0 items-center gap-1.5">{trailing}</div>}
    </div>
  );
}