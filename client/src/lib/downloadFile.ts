import { toast } from 'sonner';
import { filesApi } from '@/features/files/filesApi';

export async function downloadFile(fileId: string, fileName: string) {
  try {
    const { url } = await filesApi.getUrl(fileId, { download: true });
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName; // ignored cross-origin; the URL's Content-Disposition forces the download
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } catch (error) {
    toast.error(error instanceof Error ? error.message : "Couldn't start the download.");
  }
}