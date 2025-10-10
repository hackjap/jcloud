import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  ReactNode,
  useEffect,
} from 'react';
import { Project, ContextItem, GroupedContexts } from '../types';
import { groupByProject } from '../utils/projectUtils';
import { getProjectService } from '../services';
import { useWorkspaceState } from './workspaceContext';

interface ProjectContextType {
  projects: Project[];
  contexts: ContextItem[];
  groupedContexts: GroupedContexts;
  isLoading: boolean;
  error: string | null;

  selectedProjectIds: string[];
  setSelectedProjectIds: (ids: string[]) => void;

  loadProjectData: () => Promise<void>;
  addProject: (project: Project) => Promise<void>;
  updateProject: (id: string, project: Partial<Project>) => Promise<void>;
  removeProject: (id: string) => Promise<void>;

  addContext: (context: ContextItem) => Promise<void>;
  updateContext: (id: string, context: Partial<ContextItem>) => Promise<void>;
  removeContext: (id: string) => Promise<void>;

  getProjectById: (id: string) => Project | undefined;
  getContextsByProject: (projectId: string) => ContextItem[];
}

const ProjectContext = createContext<ProjectContextType | undefined>(undefined);

export function ProjectProvider({ children }: { children: ReactNode }) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [contexts, setContexts] = useState<ContextItem[]>([]);
  const [groupedContexts, setGroupedContexts] = useState<GroupedContexts>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedProjectIds, setSelectedProjectIds] = useState<string[]>([]);
  const { selectedWorkspace } = useWorkspaceState();

  const loadProjectData = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const projectService = getProjectService();
      const { projects, contexts } = await projectService.loadProjectData(
        selectedWorkspace?.id
      );

      setContexts(contexts);

      // 그룹화 수행 (미지정 컨텍스트는 'none' 버킷으로 합산)
      const grouped = groupByProject(projects, contexts);
      setGroupedContexts(grouped);

      // 프로젝트 목록에 'none' 버킷이 존재하면 synthetic 프로젝트를 포함
      const maybeProjects = grouped['none']
        ? (() => {
            const noneProject = grouped['none'].project;
            const exists = projects.some(p => p.id === noneProject.id);
            return exists ? projects : [...projects, noneProject];
          })()
        : projects;

      setProjects(maybeProjects);

      // 워크스페이스 변경 시에도 항상 모든 프로젝트 선택 ('All Projects' 기본값)
      if (maybeProjects.length > 0) {
        setSelectedProjectIds(maybeProjects.map(p => p.id));
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : '데이터 로드 중 오류가 발생했습니다.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [selectedWorkspace?.id]);

  useEffect(() => {
    loadProjectData();
  }, [loadProjectData]);

  const addProject = useCallback(async (project: Project) => {
    try {
      const projectService = getProjectService();
      const createdProject = await projectService.addProject(project);

      setProjects(prev => [...prev, createdProject]);

      setGroupedContexts(prev => ({
        ...prev,
        [createdProject.id]: {
          project: createdProject,
          contexts: [],
        },
      }));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : '프로젝트 추가 중 오류가 발생했습니다.'
      );
      throw err;
    }
  }, []);

  const updateProject = useCallback(
    async (id: string, updatedProject: Partial<Project>) => {
      try {
        const projectService = getProjectService();
        const updated = await projectService.updateProject(id, updatedProject);

        setProjects(prev => prev.map(p => (p.id === id ? updated : p)));

        setGroupedContexts(prev => {
          if (prev[id]) {
            return {
              ...prev,
              [id]: {
                ...prev[id],
                project: updated,
              },
            };
          }
          return prev;
        });
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : '프로젝트 업데이트 중 오류가 발생했습니다.'
        );
        throw err;
      }
    },
    []
  );

  const removeProject = useCallback(async (id: string) => {
    try {
      const projectService = getProjectService();
      await projectService.removeProject(id);

      setProjects(prev => prev.filter(p => p.id !== id));
      setContexts(prev => prev.filter(c => c.projectId !== id));

      setGroupedContexts(prev => {
        const { [id]: removed, ...rest } = prev;
        return rest;
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : '프로젝트 삭제 중 오류가 발생했습니다.'
      );
      throw err;
    }
  }, []);

  const addContext = useCallback(async (context: ContextItem) => {
    try {
      const projectService = getProjectService();
      const createdContext = await projectService.addContext(context);

      setContexts(prev => [...prev, createdContext]);

      setGroupedContexts(prev => ({
        ...prev,
        [createdContext.projectId]: {
          ...prev[createdContext.projectId],
          contexts: [
            ...(prev[createdContext.projectId]?.contexts || []),
            createdContext,
          ],
        },
      }));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : '컨텍스트 추가 중 오류가 발생했습니다.'
      );
      throw err;
    }
  }, []);

  const updateContext = useCallback(
    async (id: string, updatedContext: Partial<ContextItem>) => {
      try {
        const projectService = getProjectService();
        const updated = await projectService.updateContext(id, updatedContext);

        setContexts(prev => prev.map(c => (c.id === id ? updated : c)));

        setGroupedContexts(prev => ({
          ...prev,
          [updated.projectId]: {
            ...prev[updated.projectId],
            contexts: prev[updated.projectId].contexts.map(c =>
              c.id === id ? updated : c
            ),
          },
        }));
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : '컨텍스트 업데이트 중 오류가 발생했습니다.'
        );
        throw err;
      }
    },
    []
  );

  const removeContext = useCallback(
    async (id: string) => {
      try {
        const context = contexts.find(c => c.id === id);
        if (!context) {
          throw new Error('컨텍스트를 찾을 수 없습니다.');
        }

        const projectService = getProjectService();
        await projectService.removeContext(id);

        setContexts(prev => prev.filter(c => c.id !== id));

        setGroupedContexts(prev => ({
          ...prev,
          [context.projectId]: {
            ...prev[context.projectId],
            contexts: prev[context.projectId].contexts.filter(c => c.id !== id),
          },
        }));
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : '컨텍스트 삭제 중 오류가 발생했습니다.'
        );
        throw err;
      }
    },
    [contexts]
  );

  const getProjectById = useCallback(
    (id: string) => {
      return projects.find(p => p.id === id);
    },
    [projects]
  );

  const getContextsByProject = useCallback(
    (projectId: string) => {
      return contexts.filter(c => c.projectId === projectId);
    },
    [contexts]
  );

  const value: ProjectContextType = {
    projects,
    contexts,
    groupedContexts,
    isLoading,
    error,
    selectedProjectIds,
    setSelectedProjectIds,
    loadProjectData,
    addProject,
    updateProject,
    removeProject,
    addContext,
    updateContext,
    removeContext,
    getProjectById,
    getContextsByProject,
  };

  return (
    <ProjectContext.Provider value={value}>{children}</ProjectContext.Provider>
  );
}

export function useProjectState() {
  const context = useContext(ProjectContext);
  if (context === undefined) {
    throw new Error('useProjectState must be used within a ProjectProvider');
  }
  return context;
}
