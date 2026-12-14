import { useQuery } from '@tanstack/react-query';
import { FileText, HardDrive, Trash2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { insightsApi } from './insightsApi';
import { FileTypeIcon } from '@/components/FileTypeIcon';
import { ListCard, ListRow } from '@/components/ListCard';
import { PageHeader } from '@/components/PageHeader';
import { Skeleton } from '@/components/ui/skeleton';
import { formatBytes } from '@/lib/formatBytes';

const kindColor: Record<string, string> = {
  PDF: 'bg-red-400',
  Document: 'bg-sky-400',
  Spreadsheet: 'bg-emerald-400',
  Presentation: 'bg-orange-400',
  Image: 'bg-violet-400',
  Video: 'bg-fuchsia-400',
  Audio: 'bg-amber-400',
  Archive: 'bg-yellow-500',
  Code: 'bg-teal-400',
  Other: 'bg-muted-foreground/50',
};

function StatCard({ icon, label, value, hint }: { icon: ReactNode; label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="mb-3 flex items-center gap-2 text-xs font-medium text-muted-foreground">
        <span className="flex size-7 items-center justify-center rounded-md bg-primary/10 text-primary">{icon}</span>
        {label}
      </div>
      <div className="text-2xl font-semibold tabular-nums tracking-tight">{value}</div>
      {hint && <div className="mt-1 text-xs text-muted-foreground">{hint}</div>}
    </div>
  );
}

function InsightsSkeleton() {
  return (
    <div className="space-y-6" aria-hidden="true">
      <div className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => <Skeleton key={i} className="h-28 rounded-xl" />)}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Skeleton className="h-64 rounded-xl" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
      <Skeleton className="h-56 rounded-xl" />
    </div>
  );
}

export function InsightsScreen({ onOpenPreview }: { onOpenPreview: (fileId: string) => void }) {
  const { data, isLoading } = useQuery({ queryKey: ['organization', 'insights'], queryFn: insightsApi.get });

  return (
    <div>
      <PageHeader title="Insights" description="Where your storage goes and what happened this week." />
      {isLoading || !data ? (
        <InsightsSkeleton />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard icon={<FileText className="size-4" />} label="Files" value={data.totalFiles.toLocaleString()} />
            <StatCard
              icon={<HardDrive className="size-4" />}
              label="Storage used"
              value={formatBytes(data.totalBytes)}
              hint={`${((data.totalBytes / Math.max(data.limitBytes, 1)) * 100).toFixed(1)}% of ${formatBytes(data.limitBytes)}`}
            />
            <StatCard icon={<Trash2 className="size-4" />} label="In Trash" value={formatBytes(data.trashBytes)} hint="Counts toward your limit until purged" />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <section className="rounded-xl border border-border bg-card p-4">
              <h2 className="mb-4 text-sm font-semibold">Storage by type</h2>
              {data.byType.length === 0 ? (
                <p className="text-sm text-muted-foreground">No files yet.</p>
              ) : (
                <ul className="space-y-3">
                  {data.byType.map((t) => (
                    <li key={t.kind}>
                      <div className="mb-1 flex items-baseline justify-between text-sm">
                        <span>{t.kind} <span className="text-xs text-muted-foreground">· {t.count}</span></span>
                        <span className="text-xs tabular-nums text-muted-foreground">{formatBytes(t.bytes)}</span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                        <div
                          className={`h-full rounded-full ${kindColor[t.kind] ?? kindColor.Other}`}
                          style={{ width: `${Math.max((t.bytes / Math.max(data.totalBytes, 1)) * 100, 2)}%` }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-xl border border-border bg-card p-4">
              <h2 className="mb-4 text-sm font-semibold">Uploads, last 7 days</h2>
              {(() => {
                const peak = Math.max(...data.uploadsByDay.map((d) => d.count), 1);
                return (
                  <div className="flex h-44 items-end gap-2">
                    {data.uploadsByDay.map((day) => (
                      <div key={day.date} className="flex flex-1 flex-col items-center justify-end gap-1.5">
                        <span className="text-xs tabular-nums text-muted-foreground">{day.count}</span>
                        <div className="w-full rounded-t-md bg-primary/80" style={{ height: `${Math.max((day.count / peak) * 100, day.count > 0 ? 6 : 2)}%`, opacity: day.count > 0 ? 1 : 0.25 }} />
                        <span className="text-[11px] text-muted-foreground">
                          {new Date(`${day.date}T00:00:00`).toLocaleDateString([], { weekday: 'short' })}
                        </span>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </section>
          </div>

          <section>
            <h2 className="mb-2 text-sm font-semibold">Largest files</h2>
            {data.largest.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nothing to show yet.</p>
            ) : (
              <ListCard>
                {data.largest.map((file) => (
                  <ListRow
                    key={file.id}
                    icon={<FileTypeIcon name={file.name} className="size-4" />}
                    name={<span title={file.name}>{file.name}</span>}
                    onOpen={() => onOpenPreview(file.id)}
                    trailing={<span className="text-xs tabular-nums text-muted-foreground">{formatBytes(file.size)}</span>}
                  />
                ))}
              </ListCard>
            )}
          </section>
        </div>
      )}
    </div>
  );
}