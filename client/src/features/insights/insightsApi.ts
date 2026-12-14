import { apiClient } from '@/lib/apiClient';

export interface InsightsResponse {
  totalFiles: number;
  totalBytes: number;
  trashBytes: number;
  limitBytes: number;
  byType: { kind: string; count: number; bytes: number }[];
  largest: { id: string; name: string; size: number }[];
  uploadsByDay: { date: string; count: number }[];
}

export const insightsApi = {
  get: () => apiClient.get<InsightsResponse>('/api/organizations/insights'),
};