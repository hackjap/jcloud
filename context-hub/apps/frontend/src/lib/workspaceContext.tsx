import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { config } from '../lib/config';

export interface Workspace {
  id: string;
  name: string;
  description?: string;
  status?: 'active' | 'archived' | string;
  created_at?: string;
  updated_at?: string;
}

interface WorkspaceContextValue {
  workspaces: Workspace[];
  isLoading: boolean;
  error: string | null;
  selectedWorkspace: Workspace | null;
  setSelectedWorkspaceId: (id: string | null) => void;
  refresh: () => Promise<void>;
  // Optional guard that can interrupt workspace changes (e.g., confirm modals)
  setBeforeWorkspaceChangeGuard: (
    guard: ((next: Workspace | null, current: Workspace | null) => boolean | Promise<boolean>) | null
  ) => void;
}

const STORAGE_KEY = 'context-hub:selected-workspace-id';

const WorkspaceContext = createContext<WorkspaceContextValue | undefined>(undefined);

export const WorkspaceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string | null>(() => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        return localStorage.getItem(STORAGE_KEY);
      }
    } catch (_) {}
    return null;
  });

  const selectedWorkspace = useMemo(
    () => Array.isArray(workspaces) ? workspaces.find(w => w.id === selectedWorkspaceId) ?? null : null,
    [workspaces, selectedWorkspaceId]
  );

  // Before-change guard
  const [beforeChangeGuard, setBeforeChangeGuard] = useState<
    ((next: Workspace | null, current: Workspace | null) => boolean | Promise<boolean>) | null
  >(null);

  const loadWorkspaces = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const base = config.apiBaseUrl;
      const res = await fetch(`${base}/workspaces?limit=100`);
      if (!res.ok) throw new Error('워크스페이스 목록을 불러오지 못했습니다.');
      const data = await res.json();
      
      // API 응답이 {workspaces: [...]} 형태이므로 적절히 추출
      const list = data && data.workspaces && Array.isArray(data.workspaces) ? data.workspaces : [];
      
      setWorkspaces(list);
      // 선택된 워크스페이스가 로컬스토리지에 저장되어 있으나
      // 서버에서 더 이상 존재하지 않는 경우 선택 해제하여 사용자가 다시 선택하도록 강제
      if (selectedWorkspaceId && list.length > 0 && !list.find((w: Workspace) => w.id === selectedWorkspaceId)) {
        setSelectedWorkspaceId(null);
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch (e) {
      console.error('워크스페이스 로딩 에러:', e);
      setError(e instanceof Error ? e.message : '알 수 없는 오류');
      setWorkspaces([]); // 에러 발생시 빈 배열로 안전하게 설정
    } finally {
      setIsLoading(false);
    }
  }, [selectedWorkspaceId]);

  useEffect(() => {
    loadWorkspaces();
  }, [loadWorkspaces]);

  const setSelectedWorkspaceIdSafe = useCallback(async (id: string | null) => {
    // Resolve target workspace object from provided id for guard context
    const nextWorkspace = id && Array.isArray(workspaces) ? workspaces.find(w => w.id === id) ?? null : null;
    const currentWorkspace = selectedWorkspace;

    if (beforeChangeGuard) {
      try {
        const ok = await Promise.resolve(beforeChangeGuard(nextWorkspace, currentWorkspace));
        if (!ok) return; // Abort change
      } catch (_) {
        return; // On guard error, fail safe and abort change
      }
    }

    setSelectedWorkspaceId(id);
    if (id) localStorage.setItem(STORAGE_KEY, id);
    else localStorage.removeItem(STORAGE_KEY);
  }, [beforeChangeGuard, selectedWorkspace, workspaces]);

  const setBeforeWorkspaceChangeGuard = useCallback((guard: ((next: Workspace | null, current: Workspace | null) => boolean | Promise<boolean>) | null) => {
    setBeforeChangeGuard(() => guard);
  }, []);

  const value: WorkspaceContextValue = {
    workspaces,
    isLoading,
    error,
    selectedWorkspace,
    setSelectedWorkspaceId: setSelectedWorkspaceIdSafe,
    refresh: loadWorkspaces,
    setBeforeWorkspaceChangeGuard,
  };

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
};

export const useWorkspaceState = () => {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    // 안전한 폴백(테스트/부분 마운트 환경에서 크래시 방지)
    return {
      workspaces: [],
      isLoading: false,
      error: null,
      selectedWorkspace: null,
      setSelectedWorkspaceId: () => {},
      refresh: async () => {},
      setBeforeWorkspaceChangeGuard: () => {},
    } as WorkspaceContextValue;
  }
  return ctx;
};
