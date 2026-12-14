import { Clock, FolderOpen, Gauge, Home, Star, Trash2, Users } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export type View = 'home' | 'my-drive' | 'recent' | 'search' | 'trash' | 'starred' | 'shared' | 'insights';

export interface NavItem {
  view: View;
  label: string;
  icon: LucideIcon;
}

export const navItems: NavItem[] = [
  { view: 'home', label: 'Home', icon: Home },
  { view: 'my-drive', label: 'Documents', icon: FolderOpen },
  { view: 'shared', label: 'Shared with me', icon: Users },
  { view: 'recent', label: 'Recent', icon: Clock },
  { view: 'starred', label: 'Starred', icon: Star },
  { view: 'insights', label: 'Insights', icon: Gauge },
  { view: 'trash', label: 'Trash', icon: Trash2 },
];