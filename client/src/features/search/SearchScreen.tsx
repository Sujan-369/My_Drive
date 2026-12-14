import { useMemo, useState } from 'react';
import { Folder } from 'lucide-react';
import { useSearch } from './useSearch';
import { getCategory, type SearchCategory } from './categorize';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/EmptyState';
import { FileTypeIcon } from '@/components/FileTypeIcon';
import { ListCard, ListRow } from '@/components/ListCard';
import { PageHeader } from '@/components/PageHeader';
import { ListSkeleton } from '@/components/skeletons';
import { formatBytes } from '@/lib/formatBytes';
import { cn } from '@/lib/utils';

interface SearchScreenProps {
  query: string;
  onOpenPreview: (fileId: string) => void;
  onClear: () => void;
}

const categories: SearchCategory[] = ['All', 'Documents', 'Folders', 'Images', 'Spreadsheets'];

function highlightMatch(name: string, query: string) {
  const index = name.toLowerCase().indexOf(query.toLowerCase());
  if (index === -1 || !query) return name;
  return (
    <>
      {name.slice(0, index)}
      <span className="font-semibold text-primary">{name.slice(index, index + query.length)}</span>
      {name.slice(index + query.length)}
    </>
  );
}

export function SearchScreen({ query, onOpenPreview, onClear }: SearchScreenProps) {
  const { data: results, isLoading } = useSearch(query);
  const [category, setCategory] = useState<SearchCategory>('All');
  const hasQuery = query.trim().length > 0;

  const filtered = useMemo(() => {
    if (!results) return [];
    return category === 'All' ? results : results.filter((r) => getCategory(r.name, r.type) === category);
  }, [results, category]);

  return (
    <div>
      <PageHeader
        title={hasQuery ? `Results for “${query}”` : 'Search'}
        description={hasQuery && results ? `${results.length} result${results.length === 1 ? '' : 's'}` : undefined}
        actions={<Button variant="outline" onClick={onClear}>Clear search</Button>}
      />
      {!hasQuery ? (
        <div className="py-4">
          <EmptyState variant="search" title="Search your documents" description="Press Ctrl K and type to find files and folders." />
        </div>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            {categories.map((c) => (
              <button
                key={c}
                onClick={() => setCategory(c)}
                className={cn('rounded-full px-3 py-1.5 text-sm transition-colors', category === c ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-muted/70')}
              >
                {c}
              </button>
            ))}
          </div>
          {isLoading ? (
            <ListSkeleton />
          ) : filtered.length === 0 ? (
            <div className="py-4">
              <EmptyState variant="search" title="No results found" description="Try a different spelling or a shorter search." />
            </div>
          ) : (
            <ListCard>
              {filtered.map((result) => (
                <ListRow
                  key={result.id}
                  icon={result.type === 'Folder' ? <Folder className="size-4 text-primary/80" /> : <FileTypeIcon name={result.name} className="size-4" />}
                  name={highlightMatch(result.name, query)}
                  onOpen={result.type === 'File' ? () => onOpenPreview(result.id) : undefined}
                  trailing={result.size !== null && <span className="text-xs tabular-nums text-muted-foreground">{formatBytes(result.size)}</span>}
                />
              ))}
            </ListCard>
          )}
        </>
      )}
    </div>
  );
}