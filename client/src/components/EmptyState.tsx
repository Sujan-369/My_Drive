import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type EmptyVariant = 'folder' | 'files' | 'trash' | 'star' | 'share' | 'search' | 'activity';

const art: Record<EmptyVariant, ReactNode> = {
  folder: (<><path d="M12 34a6 6 0 0 1 6-6h14l7 8h29a6 6 0 0 1 6 6v26a6 6 0 0 1-6 6H18a6 6 0 0 1-6-6z" /><path d="M48 46v16M40 54h16" /></>),
  files: (<><rect x="26" y="14" width="42" height="54" rx="6" /><path d="M18 26v48a6 6 0 0 0 6 6h34" /><path d="M36 34h22M36 44h22M36 54h14" /></>),
  trash: (<><path d="M20 30h56M38 30v-8a4 4 0 0 1 4-4h12a4 4 0 0 1 4 4v8" /><path d="M26 30l4 46a6 6 0 0 0 6 5h24a6 6 0 0 0 6-5l4-46" /><path d="M42 44v24M54 44v24" /></>),
  star: <path d="M48 16l9.8 19.9 21.9 3.2-15.8 15.4 3.7 21.8L48 66.2 28.4 76.3l3.7-21.8L16.3 39.1l21.9-3.2z" />,
  share: (<><circle cx="36" cy="36" r="10" /><circle cx="62" cy="40" r="8" /><path d="M16 74a20 20 0 0 1 40 0M56 58a16 16 0 0 1 24 16" /></>),
  search: (<><circle cx="42" cy="42" r="20" /><path d="M57 57l20 20M34 42h16" /></>),
  activity: (<><circle cx="48" cy="48" r="30" /><path d="M48 30v18l12 8" /></>),
};

interface EmptyStateProps {
  variant: EmptyVariant;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ variant, title, description, action, className }: EmptyStateProps) {
  return (
    <div className={cn('flex flex-col items-center px-6 py-14 text-center', className)}>
      <svg viewBox="0 0 96 96" className="mb-5 size-24 text-primary/60" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {art[variant]}
        <circle cx="80" cy="16" r="4" className="fill-brand-gold stroke-none" />
      </svg>
      <p className="text-base font-medium">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}