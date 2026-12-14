import type { QueryClient } from '@tanstack/react-query';
import { activityApi } from '@/features/activity/activityApi';
import { filesApi } from '@/features/files/filesApi';
import { foldersApi } from '@/features/folders/foldersApi';
import { sharingApi } from '@/features/sharing/sharingApi';
import type { View } from '@/lib/navigation';

export const RECENT_FILES_COUNT = 8;

export function prefetchFolder(queryClient: QueryClient, folderId: string | null) {
  void queryClient.prefetchQuery({ queryKey: ['folders', folderId], queryFn: () => foldersApi.getByParent(folderId) });
  void queryClient.prefetchQuery({ queryKey: ['files', folderId], queryFn: () => filesApi.getByFolder(folderId) });
}

export function prefetchView(queryClient: QueryClient, view: View) {
  const prefetch = (queryKey: unknown[], queryFn: () => Promise<unknown>) =>
    void queryClient.prefetchQuery({ queryKey, queryFn });

  switch (view) {
    case 'home':
      prefetch(['files', 'recent', RECENT_FILES_COUNT], () => filesApi.getRecent(RECENT_FILES_COUNT));
      break;
    case 'my-drive':
      prefetchFolder(queryClient, null);
      break;
    case 'recent':
      prefetch(['activity', 'recent', 50], () => activityApi.getRecent(50));
      break;
    case 'starred':
      prefetch(['folders', 'starred'], foldersApi.getStarred);
      prefetch(['files', 'starred'], filesApi.getStarred);
      break;
    case 'trash':
      prefetch(['folders', 'trash'], foldersApi.getTrash);
      prefetch(['files', 'trash'], filesApi.getTrash);
      break;
    case 'shared':
      prefetch(['shares', 'shared-with-me'], sharingApi.getSharedWithMe);
      break;
    default:
      break;
  }
}