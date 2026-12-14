import { Skeleton } from '@/components/ui/skeleton';

const nameWidths = ['w-2/5', 'w-1/3', 'w-1/2', 'w-2/5', 'w-1/4', 'w-1/3', 'w-1/2'];

export function PageHeaderSkeleton() {
  return (
    <div className="mb-6 space-y-2" aria-hidden="true">
      <Skeleton className="h-7 w-48" />
      <Skeleton className="h-4 w-64" />
    </div>
  );
}

export function TableSkeleton({ rows = 7 }: { rows?: number }) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card" aria-hidden="true">
      <div className="flex items-center gap-4 border-b border-border px-4 py-3">
        <Skeleton className="size-4 rounded" />
        <Skeleton className="h-3 w-16" />
      </div>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-4 border-b border-border px-4 py-3.5 last:border-b-0">
          <Skeleton className="size-4 shrink-0 rounded" />
          <Skeleton className="size-5 shrink-0 rounded" />
          <Skeleton className={`h-4 ${nameWidths[i % nameWidths.length]}`} />
          <div className="flex-1" />
          <Skeleton className="hidden h-3 w-24 md:block" />
          <Skeleton className="hidden h-3 w-14 sm:block" />
          <Skeleton className="hidden h-3 w-16 lg:block" />
          <Skeleton className="size-6 rounded-full" />
        </div>
      ))}
    </div>
  );
}

export function GridSkeleton({ count = 10 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="overflow-hidden rounded-xl border border-border bg-card">
          <Skeleton className="h-28 rounded-none" />
          <div className="space-y-2 p-3">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card" aria-hidden="true">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3 border-b border-border px-4 py-3.5 last:border-b-0">
          <Skeleton className="size-5 shrink-0 rounded" />
          <Skeleton className={`h-4 ${nameWidths[i % nameWidths.length]}`} />
          <div className="flex-1" />
          <Skeleton className="h-3 w-16" />
        </div>
      ))}
    </div>
  );
}

export function ActivitySkeleton() {
  return (
    <div className="space-y-6" aria-hidden="true">
      {[3, 4].map((rows, g) => (
        <div key={g}>
          <Skeleton className="mb-2 h-4 w-20" />
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            {Array.from({ length: rows }, (_, i) => (
              <div key={i} className="flex items-center gap-3 border-b border-border px-4 py-3.5 last:border-b-0">
                <Skeleton className="size-4 shrink-0 rounded" />
                <Skeleton className={`h-4 ${nameWidths[(i + g) % nameWidths.length]}`} />
                <div className="flex-1" />
                <Skeleton className="h-5 w-16 rounded-full" />
                <Skeleton className="h-3 w-12" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function PreviewSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="mb-4 flex items-center gap-3">
        <Skeleton className="size-9 rounded-md" />
        <Skeleton className="h-5 w-56" />
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Skeleton className="h-[28rem] rounded-xl lg:col-span-2" />
        <div className="space-y-6">
          <Skeleton className="h-40 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
        </div>
      </div>
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div>
      <PageHeaderSkeleton />
      <TableSkeleton />
    </div>
  );
}