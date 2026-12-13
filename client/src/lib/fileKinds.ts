import {
  File as GenericFile,
  FileArchive,
  FileAudio,
  FileCode,
  FileImage,
  FileSpreadsheet,
  FileText,
  FileVideo,
  Presentation,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export interface FileKind {
  label: string;
  icon: LucideIcon;
  tone: string;
}

const groups: { kind: FileKind; extensions: string[] }[] = [
  { kind: { label: 'PDF', icon: FileText, tone: 'text-red-400' }, extensions: ['pdf'] },
  { kind: { label: 'Document', icon: FileText, tone: 'text-sky-400' }, extensions: ['doc', 'docx', 'odt', 'rtf', 'txt', 'md'] },
  { kind: { label: 'Spreadsheet', icon: FileSpreadsheet, tone: 'text-emerald-400' }, extensions: ['xls', 'xlsx', 'csv', 'ods'] },
  { kind: { label: 'Presentation', icon: Presentation, tone: 'text-orange-400' }, extensions: ['ppt', 'pptx', 'odp', 'key'] },
  { kind: { label: 'Image', icon: FileImage, tone: 'text-violet-400' }, extensions: ['jpg', 'jpeg', 'png', 'gif', 'svg', 'webp', 'bmp', 'heic'] },
  { kind: { label: 'Video', icon: FileVideo, tone: 'text-fuchsia-400' }, extensions: ['mp4', 'mov', 'avi', 'mkv', 'webm'] },
  { kind: { label: 'Audio', icon: FileAudio, tone: 'text-amber-400' }, extensions: ['mp3', 'wav', 'flac', 'm4a', 'ogg'] },
  { kind: { label: 'Archive', icon: FileArchive, tone: 'text-yellow-500' }, extensions: ['zip', 'rar', '7z', 'tar', 'gz'] },
  { kind: { label: 'Code', icon: FileCode, tone: 'text-teal-400' }, extensions: ['json', 'xml', 'yml', 'yaml', 'js', 'ts', 'tsx', 'py', 'cs', 'html', 'css', 'sql'] },
];

const byExtension = new Map<string, FileKind>(
  groups.flatMap(({ kind, extensions }) => extensions.map((ext) => [ext, kind] as const))
);

const fallback: FileKind = { label: 'File', icon: GenericFile, tone: 'text-muted-foreground' };

export function getFileKind(name: string): FileKind {
  const dot = name.lastIndexOf('.');
  const extension = dot > 0 ? name.slice(dot + 1).toLowerCase() : '';
  return byExtension.get(extension) ?? fallback;
}