import { Project, ContextItem } from '../types';

export interface ProjectData {
  projects: Project[];
  contexts: ContextItem[];
}

export interface IProjectService {
  // 선택된 워크스페이스 기준으로 데이터를 로드할 수 있도록 선택적 파라미터 추가
  loadProjectData(workspaceId?: string): Promise<ProjectData>;
  
  addProject(project: Project): Promise<Project>;
  updateProject(id: string, project: Partial<Project>): Promise<Project>;
  removeProject(id: string): Promise<void>;
  getProjectById(id: string): Promise<Project | null>;
  
  addContext(context: ContextItem): Promise<ContextItem>;
  updateContext(id: string, context: Partial<ContextItem>): Promise<ContextItem>;
  removeContext(id: string): Promise<void>;
  getContextById(id: string): Promise<ContextItem | null>;
  getContextsByProject(projectId: string): Promise<ContextItem[]>;
}
