export type PreviewKind = 'image' | 'video' | 'audio' | 'pdf' | 'text' | 'office';

const groups: Record<PreviewKind, string[]> = {
  image: ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'bmp', 'avif'],
  video: ['mp4', 'webm', 'mov', 'm4v', 'ogv'],
  audio: ['mp3', 'wav', 'ogg', 'm4a', 'flac', 'aac'],
  pdf: ['pdf'],
  text: ['txt', 'md', 'csv', 'tsv', 'json', 'xml', 'yml', 'yaml', 'log', 'ini', 'js', 'ts', 'tsx', 'jsx', 'py', 'cs', 'css', 'html', 'sql', 'sh'],
  office: ['doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx'],
};

const byExtension = new Map<string, PreviewKind>(
  Object.entries(groups).flatMap(([kind, extensions]) => extensions.map((ext) => [ext, kind as PreviewKind] as const))
);

export function getPreviewKind(name: string): PreviewKind | null {
  const dot = name.lastIndexOf('.');
  const extension = dot > 0 ? name.slice(dot + 1).toLowerCase() : '';
  return byExtension.get(extension) ?? null;
}