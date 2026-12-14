import { Folder } from 'lucide-react';
import { useRecentActivity } from '../activity/useActivity';
import type { ActivityLogResponse } from '../activity/activityApi';
import { ClearRecentButton } from '../activity/ClearRecentButton';
import { EmptyState } from '@/components/EmptyState';
import { FileTypeIcon } from '@/components/FileTypeIcon';
import { ListCard, ListRow } from '@/components/ListCard';
import { PageHeader } from '@/components/PageHeader';
import { ActivitySkeleton } from '@/components/skeletons';

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function groupByDay(entries: ActivityLogResponse[]) {
  const today = startOfDay(new Date());
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const weekAgo = new Date(today);
  weekAgo.setDate(weekAgo.getDate() - 7);

  const groups: { label: string; entries: ActivityLogResponse[] }[] = [
    { label: 'Today', entries: [] },
    { label: 'Yesterday', entries: [] },
    { label: 'This week', entries: [] },
    { label: 'Older', entries: [] },
  ];
  for (const entry of entries) {
    const day = startOfDay(new Date(entry.createdAt));
    if (day.getTime() === today.getTime()) groups[0].entries.push(entry);
    else if (day.getTime() === yesterday.getTime()) groups[1].entries.push(entry);
    else if (day >= weekAgo) groups[2].entries.push(entry);
    else groups[3].entries.push(entry);
  }
  return groups.filter((g) => g.entries.length > 0);
}

export function RecentScreen({ onOpenPreview }: { onOpenPreview: (fileId: string) => void }) {
  const { data: activity, isLoading } = useRecentActivity(50);
  const groups = activity ? groupByDay(activity) : [];

  return (
    <div>
      <PageHeader title="Recent activity" description="Everything that changed in your workspace." actions={<ClearRecentButton />} />
      {isLoading ? (
        <ActivitySkeleton />
      ) : groups.length === 0 ? (
        <div className="py-4">
          <EmptyState variant="activity" title="No recent activity" description="Uploads, renames and shares will show up here." />
        </div>
      ) : (
        <div className="space-y-6">
          {groups.map((group) => (
            <section key={group.label}>
              <h2 className="mb-2 text-sm font-semibold">{group.label}</h2>
              <ListCard>
                {group.entries.map((entry) => (
                  <ListRow
                    key={entry.id}
                    icon={entry.resourceType === 'Folder' ? <Folder className="size-4 text-primary/80" /> : <FileTypeIcon name={entry.resourceName} className="size-4" />}
                    name={entry.resourceName}
                    onOpen={entry.resourceType === 'File' ? () => onOpenPreview(entry.resourceId) : undefined}
                    trailing={
                      <>
                        <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">{entry.action}</span>
                        <span className="w-16 text-right text-xs tabular-nums text-muted-foreground">{formatTime(entry.createdAt)}</span>
                      </>
                    }
                  />
                ))}
              </ListCard>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}