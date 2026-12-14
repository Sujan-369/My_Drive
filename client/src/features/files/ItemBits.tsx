import { Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function StarButton({ starred, name, onClick }: { starred: boolean; name: string; onClick: () => void }) {
  return (
    <Button
      variant="ghost"
      size="icon"
      className="size-11 sm:size-9"
      aria-label={starred ? `Remove star from ${name}` : `Star ${name}`}
      aria-pressed={starred}
      onClick={onClick}
    >
      <Star className={cn('size-4', starred ? 'fill-primary text-primary' : 'text-muted-foreground')} />
    </Button>
  );
}

export function SharedBadge({ className }: { className?: string }) {
  return <span className={cn('shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary', className)}>Shared</span>;
}