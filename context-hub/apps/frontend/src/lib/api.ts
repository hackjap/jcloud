// Context API 클라이언트

export interface Context {
  id: string;
  name: string;
  description: string;
  context_type: string;
  content: Record<string, any>;
  document_ids: string[];
  session_id?: string;
  user_id?: string;
  version: string;
  is_active: boolean;
  metadata: Record<string, any>;
  token_count?: number;
  embedding_status?: 'processing' | 'success' | 'failed';
  embedding_error?: string | null;
  last_embedded_at?: string | null;
  embedding_attempts?: number;
  created_at: string;
  updated_at: string;
  created_by?: string;
  updated_by?: string;
}

export interface ContextList {
  contexts: Context[];
  total: number;
  page: number;
  size: number;
  has_next: boolean;
}

export interface ContextCreate {
  name: string;
  description?: string;
  context_type: string;
  content: Record<string, any>;
  document_ids?: string[];
  session_id?: string;
  user_id?: string;
  version?: string;
  is_active?: boolean;
  metadata?: Record<string, any>;
  created_by?: string;
  workspace_id?: string;
}

export interface ContextUpdate {
  name?: string;
  description?: string;
  context_type?: string;
  content?: Record<string, any>;
  document_ids?: string[];
  session_id?: string;
  user_id?: string;
  version?: string;
  is_active?: boolean;
  metadata?: Record<string, any>;
  updated_by?: string;
}

export interface ContextSearch {
  query?: string;
  context_type?: string;
  session_id?: string;
  user_id?: string;
  is_active?: boolean;
  document_ids?: string[];
  page?: number;
  size?: number;
}

export interface Project {
  id: string;
  name: string;
  description?: string;
  tags?: string[];
  created_at: string;
  updated_at: string;
  contextCount?: number; // 프로젝트별 컨텍스트 개수
}

export interface ProjectCreate {
  name: string;
  description?: string;
  tags?: string[];
  workspace_id?: string;
}

export interface ProjectSortOptions {
  sortBy?: 'created_at' | 'updated_at' | 'name' | 'status';
  sortOrder?: 'asc' | 'desc';
}

import { config } from './config';

// API Base URL from configuration
const API_BASE_URL = config.apiBaseUrl;

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public details?: any
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new ApiError(
      errorData.detail || `HTTP ${response.status}`,
      response.status,
      errorData
    );
  }
  return response.json();
}

// Context CRUD API 함수들
export const contextApi = {
  // Context 목록 조회
  async getContexts(params?: {
    skip?: number;
    limit?: number;
    context_type?: string;
    session_id?: string;
    user_id?: string;
    is_active?: boolean;
    document_ids?: string[];
    tags?: string;
    version?: string;
    team?: string;
  }): Promise<ContextList> {
    const searchParams = new URLSearchParams();

    if (params?.skip !== undefined)
      searchParams.append('skip', params.skip.toString());
    if (params?.limit !== undefined)
      searchParams.append('limit', params.limit.toString());
    if (params?.context_type)
      searchParams.append('context_type', params.context_type);
    if (params?.session_id)
      searchParams.append('session_id', params.session_id);
    if (params?.user_id) searchParams.append('user_id', params.user_id);
    if (params?.is_active !== undefined)
      searchParams.append('is_active', params.is_active.toString());
    if (params?.document_ids) {
      params.document_ids.forEach(id =>
        searchParams.append('document_ids', id)
      );
    }
    if (params?.tags) searchParams.append('tags', params.tags);
    if (params?.version) searchParams.append('version', params.version);
    if (params?.team) searchParams.append('team', params.team);

    const url = `${API_BASE_URL}/contexts?${searchParams.toString()}`;
    const response = await fetch(url);
    return handleResponse<ContextList>(response);
  },

  // Context 상세 조회
  async getContext(id: string): Promise<Context> {
    const response = await fetch(`${API_BASE_URL}/contexts/${id}`);
    return handleResponse<Context>(response);
  },

  // 사용 가능한 태그 목록 조회
  async getAvailableTags(): Promise<string[]> {
    const response = await fetch(`${API_BASE_URL}/tags`);
    return handleResponse<string[]>(response);
  },

  // 워크스페이스 범위의 태그 목록 조회
  async getWorkspaceTags(workspaceId: string): Promise<string[]> {
    const response = await fetch(`${API_BASE_URL}/workspaces/${workspaceId}/tags`);
    return handleResponse<string[]>(response);
  },

  // Context 생성
  async createContext(context: ContextCreate): Promise<Context> {
    const response = await fetch(`${API_BASE_URL}/contexts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(context),
    });
    return handleResponse<Context>(response);
  },

  // Context 수정
  async updateContext(id: string, context: ContextUpdate): Promise<Context> {
    const response = await fetch(`${API_BASE_URL}/contexts/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(context),
    });
    return handleResponse<Context>(response);
  },

  // Context 삭제
  async deleteContext(id: string): Promise<Context> {
    const response = await fetch(`${API_BASE_URL}/contexts/${id}`, {
      method: 'DELETE',
    });
    return handleResponse<Context>(response);
  },

  // Embedding: trigger re-embedding asynchronously
  async triggerEmbedding(id: string): Promise<{ context_id: string; scheduled: boolean }> {
    const response = await fetch(`${API_BASE_URL}/contexts/${id}/embed`, {
      method: 'POST',
    });
    return handleResponse<{ context_id: string; scheduled: boolean }>(response);
  },

  // Embedding: get current embedding status
  async getEmbeddingStatus(id: string): Promise<{
    context_id: string;
    status: 'processing' | 'success' | 'failed';
    error?: string | null;
    last_embedded_at?: string | null;
    attempts?: number;
  }> {
    const response = await fetch(`${API_BASE_URL}/contexts/${id}/embedding-status`);
    return handleResponse(response);
  },

  // Context 검색
  async searchContexts(searchParams: ContextSearch): Promise<Context[]> {
    const response = await fetch(`${API_BASE_URL}/contexts/search`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(searchParams),
    });
    return handleResponse<Context[]>(response);
  },

  // Project API
  async createProject(project: ProjectCreate): Promise<Project> {
    const response = await fetch(`${API_BASE_URL}/projects`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(project),
    });
    return handleResponse<Project>(response);
  },

  async checkProjectNameExists(name: string, workspaceId?: string): Promise<boolean> {
    const params = new URLSearchParams({ name });
    if (workspaceId) {
      params.append('workspace_id', workspaceId);
    }
    
    const response = await fetch(
      `${API_BASE_URL}/projects/check-name?${params.toString()}`,
      {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );
    return handleResponse<{ exists: boolean }>(response).then(
      result => result.exists
    );
  },

  // 프로젝트 목록 조회
  async getProjects(options?: ProjectSortOptions): Promise<Project[]> {
    const searchParams = new URLSearchParams();
    
    if (options?.sortBy) {
      searchParams.append('sort_by', options.sortBy);
    }
    if (options?.sortOrder) {
      searchParams.append('sort_order', options.sortOrder);
    }
    
    const url = `${API_BASE_URL}/projects${searchParams.toString() ? `?${searchParams.toString()}` : ''}`;
    

    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });
    
    const result = await handleResponse<Project[]>(response);
    

    
    return result;
  },

  // 모든 프로젝트의 컨텍스트 개수를 한 번에 조회 (bulk API)
  async getAllProjectContextCounts(options?: ProjectSortOptions): Promise<Record<string, number>> {
    const searchParams = new URLSearchParams();
    
    if (options?.sortBy) {
      searchParams.append('sort_by', options.sortBy);
    }
    if (options?.sortOrder) {
      searchParams.append('sort_order', options.sortOrder);
    }
    
    const url = `${API_BASE_URL}/projects/context-counts${searchParams.toString() ? `?${searchParams.toString()}` : ''}`;
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });
    return handleResponse<Record<string, number>>(response);
  },

  // 워크스페이스 내 모든 프로젝트의 컨텍스트 개수를 한 번에 조회 (워크스페이스별 bulk API)
  async getWorkspaceProjectContextCounts(workspaceId: string, options?: ProjectSortOptions): Promise<Record<string, number>> {
    const searchParams = new URLSearchParams();
    
    if (options?.sortBy) {
      searchParams.append('sort_by', options.sortBy);
    }
    if (options?.sortOrder) {
      searchParams.append('sort_order', options.sortOrder);
    }
    
    const url = `${API_BASE_URL}/workspaces/${workspaceId}/projects/context-counts${searchParams.toString() ? `?${searchParams.toString()}` : ''}`;
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });
    return handleResponse<Record<string, number>>(response);
  },

  // 프로젝트 목록과 컨텍스트 개수를 함께 조회 (최적화된 버전 - bulk API 사용)
  async getProjectsWithContextCount(options?: ProjectSortOptions): Promise<Project[]> {
    // 기본값: 생성일 기준 최신순 정렬
    const sortOptions: ProjectSortOptions = {
      sortBy: options?.sortBy || 'created_at',
      sortOrder: options?.sortOrder || 'desc'
    };
    
    try {
      // 프로젝트 목록과 컨텍스트 개수를 병렬로 가져오기
      const [projects, contextCounts] = await Promise.all([
        this.getProjects(sortOptions),
        this.getAllProjectContextCounts(sortOptions)
      ]);

      // 프로젝트에 컨텍스트 개수 매핑
      return projects.map(project => ({
        ...project,
        contextCount: contextCounts[project.id] || 0
      }));
    } catch (error) {
      console.warn('Failed to get projects with context counts using bulk API, falling back to individual calls:', error);
      
      // bulk API 실패 시 개별 호출로 fallback
      const projects = await this.getProjects(sortOptions);
      
      const projectsWithCount = await Promise.allSettled(
        projects.map(async (project) => {
          try {
            const contextCount = await this.getProjectContextCount(project.id);
            return {
              ...project,
              contextCount
            };
          } catch (error) {
            console.warn(`Failed to get context count for project ${project.id}:`, error);
            return {
              ...project,
              contextCount: 0
            };
          }
        })
      );

      return projectsWithCount
        .filter((result): result is PromiseFulfilledResult<Project> => result.status === 'fulfilled')
        .map(result => result.value);
    }
  },

  // 워크스페이스 내 프로젝트 목록과 컨텍스트 개수를 함께 조회 (워크스페이스별 최적화된 버전)
  async getWorkspaceProjectsWithContextCount(workspaceId: string, options?: ProjectSortOptions): Promise<Project[]> {
    // 기본값: 생성일 기준 최신순 정렬
    const sortOptions: ProjectSortOptions = {
      sortBy: options?.sortBy || 'created_at',
      sortOrder: options?.sortOrder || 'desc'
    };
    
    try {
      // 워크스페이스 프로젝트 목록과 워크스페이스별 컨텍스트 개수를 병렬로 가져오기
      const searchParams = new URLSearchParams();
      if (sortOptions.sortBy) {
        searchParams.append('sort_by', sortOptions.sortBy);
      }
      if (sortOptions.sortOrder) {
        searchParams.append('sort_order', sortOptions.sortOrder);
      }
      
      const [projects, contextCounts] = await Promise.all([
        fetch(`${API_BASE_URL}/workspaces/${workspaceId}/projects${searchParams.toString() ? `?${searchParams.toString()}` : ''}`, {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' },
        }).then(handleResponse<Project[]>),
        this.getWorkspaceProjectContextCounts(workspaceId, sortOptions)
      ]);

      // 프로젝트에 워크스페이스별 컨텍스트 개수 매핑
      return projects.map(project => ({
        ...project,
        contextCount: contextCounts[project.id] || 0
      }));
    } catch (error) {
      console.warn('Failed to get workspace projects with context counts:', error);
      
      // 실패 시 프로젝트 목록만 반환 (컨텍스트 개수 없이)
      const searchParams = new URLSearchParams();
      if (sortOptions.sortBy) {
        searchParams.append('sort_by', sortOptions.sortBy);
      }
      if (sortOptions.sortOrder) {
        searchParams.append('sort_order', sortOptions.sortOrder);
      }
      
      const projects = await fetch(`${API_BASE_URL}/workspaces/${workspaceId}/projects${searchParams.toString() ? `?${searchParams.toString()}` : ''}`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      }).then(handleResponse<Project[]>);
      
      return projects.map(project => ({
        ...project,
        contextCount: 0 // fallback
      }));
    }
  },

  // 컨텍스트가 속한 프로젝트 조회
  async getProjectForContext(contextId: string): Promise<Project | null> {
    const response = await fetch(
      `${API_BASE_URL}/contexts/${contextId}/project`
    );
    return handleResponse<Project | null>(response);
  },

  // 프로젝트 수정
  async updateProject(
    projectId: string,
    projectData: Partial<Project>
  ): Promise<Project> {
    const response = await fetch(`${API_BASE_URL}/projects/${projectId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(projectData),
    });
    return handleResponse<Project>(response);
  },

  // 프로젝트 삭제
  async deleteProject(projectId: string): Promise<Project> {
    const response = await fetch(`${API_BASE_URL}/projects/${projectId}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
      },
    });
    return handleResponse<Project>(response);
  },

  // 특정 프로젝트에 매핑된 컨텍스트 목록 조회
  async getProjectContexts(projectId: string): Promise<Context[]> {
    const response = await fetch(
      `${API_BASE_URL}/projects/${projectId}/contexts`,
      {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );
    return handleResponse<Context[]>(response);
  },

  // 특정 프로젝트에 매핑된 컨텍스트 개수만 조회 (효율적)
  async getProjectContextCount(projectId: string): Promise<number> {
    const response = await fetch(
      `${API_BASE_URL}/projects/${projectId}/contexts/count`,
      {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );
    const result = await handleResponse<{ count: number }>(response);
    return result.count;
  },

  // 프로젝트가 매핑되지 않은 컨텍스트 목록 조회
  async getUnmappedContexts(params?: {
    skip?: number;
    limit?: number;
    context_type?: string;
    is_active?: boolean;
    tags?: string;
  }): Promise<ContextList> {
    // 1. 모든 컨텍스트 조회
    const allContexts = await this.getContexts(params);

    // 2. 모든 프로젝트 조회
    const projects = await this.getProjects();

    // 3. 각 프로젝트에 매핑된 컨텍스트 ID 수집
    const mappedContextIds = new Set<string>();

    for (const project of projects) {
      try {
        const projectContexts = await this.getProjectContexts(project.id);
        projectContexts.forEach(context => mappedContextIds.add(context.id));
      } catch (error) {
        // 프로젝트에 매핑된 컨텍스트가 없는 경우 무시
        console.warn(`No contexts found for project ${project.id}:`, error);
      }
    }

    // 4. 매핑되지 않은 컨텍스트만 필터링
    const unmappedContexts = allContexts.contexts.filter(
      context => !mappedContextIds.has(context.id)
    );

    return {
      contexts: unmappedContexts,
      total: unmappedContexts.length,
      page: 1,
      size: unmappedContexts.length,
      has_next: false,
    };
  },
};
