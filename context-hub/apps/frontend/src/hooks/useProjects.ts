import { useState, useEffect } from 'react';
import { contextApi, Project, ProjectSortOptions } from '../lib/api';
import { useWorkspaceState } from '../lib/workspaceContext';
import { config } from '../lib/config';

interface UseProjectsState {
  projects: Project[];
  loading: boolean;
  error: string | null;
}

interface UseProjectsReturn extends UseProjectsState {
  refetch: () => Promise<void>;
}

interface UseProjectsProps {
  sortOptions?: ProjectSortOptions;
}

export const useProjects = (props?: UseProjectsProps): UseProjectsReturn => {
  const [state, setState] = useState<UseProjectsState>({
    projects: [],
    loading: true,
    error: null
  });
  const { selectedWorkspace } = useWorkspaceState();

  const fetchProjects = async () => {
    try {
      setState(prev => ({ ...prev, loading: true, error: null }));
      if (selectedWorkspace?.id) {
        // 워크스페이스 범위의 프로젝트와 워크스페이스별 컨텍스트 개수를 함께 조회
        const projects = await contextApi.getWorkspaceProjectsWithContextCount(selectedWorkspace.id, props?.sortOptions);
        setState({ projects, loading: false, error: null });
      } else {
        // 글로벌 범위의 프로젝트와 글로벌 컨텍스트 개수를 함께 조회
        const projects = await contextApi.getProjectsWithContextCount(props?.sortOptions);
        setState({ projects, loading: false, error: null });
      }
    } catch (err) {
      setState({
        projects: [],
        loading: false,
        error: err instanceof Error ? err.message : 'Failed to fetch projects'
      });
    }
  };

  useEffect(() => {
    fetchProjects();
  }, [props?.sortOptions?.sortBy, props?.sortOptions?.sortOrder, selectedWorkspace?.id]);

  return {
    ...state,
    refetch: fetchProjects
  };
};
