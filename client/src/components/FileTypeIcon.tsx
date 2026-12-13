import type { LucideProps } from 'lucide-react';
import { getFileKind } from '@/lib/fileKinds';
import { cn } from '@/lib/utils';

export function FileTypeIcon({ name, className, ...props }: LucideProps & { name: string }) {
  const { icon: Icon, tone } = getFileKind(name);
  return <Icon className={cn(tone, className)} {...props} />;
}