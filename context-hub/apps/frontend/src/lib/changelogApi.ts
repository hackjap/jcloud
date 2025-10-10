import { ChangelogVersion, ChangelogFilters, ChangelogDiff, ChangelogDiffRequest } from '@/types/changelog';

const API_BASE_URL = '/api/v1/changelog';

export interface ChangelogApiResponse {
  success: boolean;
  versions: ChangelogVersion[];
  total: number;
}

export interface SyncResponse {
  success: boolean;
  message: string;
  versions_count: number;
}

export interface DiffResponse {
  success: boolean;
  old_version: string;
  new_version: string;
  added: any[];
  removed: any[];
  changed: any[];
}

/**
 * Changelog 버전 목록을 가져옵니다.
 */
export async function fetchChangelogVersions(filters?: ChangelogFilters): Promise<ChangelogApiResponse> {
  const params = new URLSearchParams();
  
  if (filters?.q) {
    params.append('q', filters.q);
  }
  if (filters?.channel) {
    params.append('channel', filters.channel);
  }
  if (filters?.type) {
    params.append('type', filters.type);
  }

  const url = `${API_BASE_URL}/versions${params.toString() ? `?${params.toString()}` : ''}`;
  
  const response = await fetch(url);
  
  if (!response.ok) {
    throw new Error(`Failed to fetch changelog versions: ${response.statusText}`);
  }
  
  return response.json();
}

/**
 * 특정 버전의 상세 정보를 가져옵니다.
 */
export async function fetchChangelogVersion(versionId: string): Promise<ChangelogVersion> {
  const response = await fetch(`${API_BASE_URL}/version/${versionId}`);
  
  if (!response.ok) {
    throw new Error(`Failed to fetch version ${versionId}: ${response.statusText}`);
  }
  
  return response.json();
}

/**
 * Changelog를 동기화합니다.
 */
export async function syncChangelog(): Promise<SyncResponse> {
  const response = await fetch(`${API_BASE_URL}/sync`, {
    method: 'POST'
  });
  
  if (!response.ok) {
    throw new Error(`Failed to sync changelog: ${response.statusText}`);
  }
  
  return response.json();
}

/**
 * 두 버전 간의 차이를 가져옵니다.
 */
export async function fetchChangelogDiff(request: ChangelogDiffRequest): Promise<DiffResponse> {
  const params = new URLSearchParams({
    old_version: request.oldVersion,
    new_version: request.newVersion
  });
  
  const response = await fetch(`${API_BASE_URL}/diff?${params.toString()}`);
  
  if (!response.ok) {
    throw new Error(`Failed to fetch diff: ${response.statusText}`);
  }
  
  return response.json();
}