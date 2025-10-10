import { Project, ContextItem } from '../types';
import { IProjectService, ProjectData } from './types';

export class ApiProjectService implements IProjectService {
  private baseUrl: string;
  private projectContextsCache = new Map<string, ContextItem[]>();
  private cacheTimestamp = 0;
  private readonly CACHE_DURATION = 30000; // 30초 캐시

  constructor(baseUrl?: string) {
    // Use env-configured API base or same-origin fallback
    const envBase = (import.meta as any)?.env?.VITE_API_BASE_URL as
      | string
      | undefined;
    this.baseUrl = baseUrl || envBase || '/api/v1';
  }

  private isCacheValid(): boolean {
    return Date.now() - this.cacheTimestamp < this.CACHE_DURATION;
  }

  private clearCache(): void {
    this.projectContextsCache.clear();
    this.cacheTimestamp = 0;
  }

  async loadProjectData(workspaceId?: string): Promise<ProjectData> {
    try {
      // 1. 선택된 워크스페이스가 있으면 워크스페이스 범위 API 사용
      const projectsUrl = workspaceId
        ? `${this.baseUrl}/workspaces/${workspaceId}/projects`
        : `${this.baseUrl}/projects`;
      const contextsUrl = workspaceId
        ? `${this.baseUrl}/workspaces/${workspaceId}/contexts`
        : `${this.baseUrl}/contexts`;

      // 1. 프로젝트 데이터 먼저 가져오기
      const projectsResponse = await fetch(projectsUrl);
      if (!projectsResponse.ok) {
        throw new Error('Failed to load projects');
      }

      const projects = await projectsResponse.json();

      // 2. 컨텍스트 데이터 가져오기 (워크스페이스별 분기 처리)
      let allContextsData: any;
      if (workspaceId) {
        // 워크스페이스 모드: 페이지네이션으로 전체 컨텍스트 수집
        const limitPerPage = 100;
        let skip = 0;
        const collected: any[] = [];
        while (skip <= 2000) {
          const res = await fetch(
            `${this.baseUrl}/workspaces/${workspaceId}/contexts?skip=${skip}&limit=${limitPerPage}`
          );
          if (!res.ok) {
            throw new Error(
              `Failed to fetch workspace contexts (page ${skip / limitPerPage + 1}): ${res.status} ${res.statusText}`
            );
          }
          const page = await res.json();
          collected.push(...page);
          if (page.length < limitPerPage) break; // 마지막 페이지
          skip += limitPerPage;
        }
        allContextsData = collected;
      } else {
        // 전체 모드: 일반 컨텍스트 API 사용
        const contextsResponse = await fetch(contextsUrl);
        if (!contextsResponse.ok) {
          throw new Error(
            `Failed to fetch contexts: ${contextsResponse.status} ${contextsResponse.statusText}`
          );
        }
        allContextsData = await contextsResponse.json();
      }

      if (process.env.NODE_ENV === 'development') {
        console.log('API Response - Projects:', projects);
        console.log('API Response - All Contexts:', allContextsData);
      }

      // 2. 캐시 확인 후 프로젝트별 컨텍스트를 병렬로 가져오기
      const assignedContexts: ContextItem[] = [];
      const assignedContextIds = new Set<string>();

      // 워크스페이스가 지정된 경우, 워크스페이스 컨텍스트 ID 셋을 만들어 교차 필터링에 사용
      const workspaceContextIds: Set<string> | null = (() => {
        if (!workspaceId) return null;
        const array = Array.isArray(allContextsData)
          ? allContextsData
          : allContextsData.contexts || [];
        const set = new Set<string>();
        array.forEach((ctx: any) => ctx?.id && set.add(ctx.id));
        return set;
      })();

      // 캐시가 유효하면 캐시된 데이터 사용
      if (this.isCacheValid() && this.projectContextsCache.size > 0) {
        for (const [projectId, cachedContexts] of this.projectContextsCache) {
          assignedContexts.push(...cachedContexts);
          cachedContexts.forEach(ctx => assignedContextIds.add(ctx.id));
        }
      } else {
        // 캐시가 없거나 만료된 경우 병렬로 모든 프로젝트 컨텍스트 가져오기
        this.clearCache();

        const projectContextPromises = projects.map(async (project: any) => {
          try {
            const contextsResponse = await fetch(
              `${this.baseUrl}/projects/${project.id}/contexts`
            );

            if (contextsResponse.ok) {
              let projectContexts = await contextsResponse.json();

              // 워크스페이스가 지정된 경우, 해당 워크스페이스에 속한 컨텍스트만 교차 필터링
              if (workspaceContextIds) {
                projectContexts = projectContexts.filter((c: any) =>
                  workspaceContextIds.has(c.id)
                );
              }

              // 개발 환경에서만 로그 출력
              if (process.env.NODE_ENV === 'development') {
                console.log(
                  `API Response - Contexts for project ${project.name}:`,
                  projectContexts
                );
              }

              // 각 컨텍스트에 올바른 projectId를 설정
              const convertedContexts = projectContexts.map((ctx: any) => ({
                id: ctx.id || `ctx-${Math.random().toString(36).substr(2, 9)}`,
                title: ctx.name || 'Untitled Context',
                content:
                  typeof ctx.content === 'string'
                    ? ctx.content
                    : ctx.content?.text ||
                      ctx.content?.raw_content ||
                      ctx.content?.content ||
                      ctx.description ||
                      '',
                description: ctx.description || '',
                tags: ctx.tags || ctx.metadata?.tags || [],
                team: ctx.team || ctx.metadata?.team || 'General',
                version: ctx.version || '1.0.0',
                projectId: project.id, // 올바른 프로젝트 ID 설정
                projectName: project.name, // 프로젝트 이름 추가
                createdAt: ctx.created_at || new Date().toISOString(),
                updatedAt: ctx.updated_at || new Date().toISOString(),
              }));

              // 캐시에 저장
              this.projectContextsCache.set(project.id, convertedContexts);

              if (process.env.NODE_ENV === 'development') {
                console.log(
                  `Converted contexts for ${project.name}:`,
                  convertedContexts
                );
              }

              return convertedContexts;
            } else {
              console.warn(
                `Failed to load contexts for project ${project.name} (${project.id})`
              );
              return [];
            }
          } catch (error) {
            console.warn(
              `Error loading contexts for project ${project.name}:`,
              error
            );
            return [];
          }
        });

        // 모든 프로젝트 컨텍스트를 병렬로 가져오기
        const allProjectContexts = await Promise.all(projectContextPromises);

        // 결과 병합
        allProjectContexts.forEach(projectContexts => {
          assignedContexts.push(...projectContexts);
          projectContexts.forEach(ctx => assignedContextIds.add(ctx.id));
        });

        // 캐시 타임스탬프 업데이트
        this.cacheTimestamp = Date.now();
      }

      // 3. 전체 컨텍스트에서 프로젝트에 할당되지 않은 컨텍스트들을 찾고 이름 기반으로 할당하거나 'none'으로 분류
      const unassignedContexts: ContextItem[] = [];

      // allContextsData가 배열인지 객체인지 확인
      const contextsArray = Array.isArray(allContextsData)
        ? allContextsData
        : allContextsData.contexts || [];

      if (contextsArray && contextsArray.length > 0) {
        contextsArray.forEach((ctx: any) => {
          if (!assignedContextIds.has(ctx.id)) {
            const assignedProjectId = this.assignProjectByName(ctx, projects);

            const contextItem = {
              id: ctx.id || `ctx-${Math.random().toString(36).substr(2, 9)}`,
              title: ctx.name || 'Untitled Context',
              content:
                typeof ctx.content === 'string'
                  ? ctx.content
                  : ctx.content?.text ||
                    ctx.content?.raw_content ||
                    ctx.content?.content ||
                    ctx.description ||
                    '',
              description: ctx.description || '',
              tags: ctx.tags || ctx.metadata?.tags || [],
              team: ctx.team || ctx.metadata?.team || 'General',
              version: ctx.version || '1.0.0',
              projectId: assignedProjectId || 'none', // 할당된 프로젝트 또는 'none'
              projectName: assignedProjectId
                ? projects.find((p: any) => p.id === assignedProjectId)?.name
                : 'none',
              createdAt: ctx.created_at || new Date().toISOString(),
              updatedAt: ctx.updated_at || new Date().toISOString(),
            };

            unassignedContexts.push(contextItem);
            if (process.env.NODE_ENV === 'development') {
              console.log('Unassigned context processed:', contextItem);
            }
          }
        });
      }

      // 4. 모든 컨텍스트 병합
      const allContexts = [...assignedContexts, ...unassignedContexts];

      // 프로젝트 데이터 변환
      const convertedProjects = projects.map((proj: any) => ({
        id: proj.id,
        name: proj.name,
        description: proj.description || '',
        team: proj.team || 'General',
        createdAt: proj.created_at || new Date().toISOString(),
        updatedAt: proj.updated_at || new Date().toISOString(),
      }));

      if (process.env.NODE_ENV === 'development') {
        console.log('Final converted projects:', convertedProjects);
        console.log('Final converted contexts count:', allContexts.length);
        console.log('Assigned contexts:', assignedContexts.length);
        console.log('Unassigned contexts:', unassignedContexts.length);
        console.log(
          'Contexts with project mapping:',
          allContexts.map(c => ({
            id: c.id,
            title: c.title,
            projectId: c.projectId,
            projectName: c.projectName,
          }))
        );
      }

      return { projects: convertedProjects, contexts: allContexts };
    } catch (error) {
      throw new Error(
        `Failed to load project data: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  private assignProjectByName(context: any, projects: any[]): string | null {
    const contextName = context.name?.toLowerCase() || '';

    // 컨텍스트 이름에 따라 프로젝트 할당
    if (contextName.includes('trombone') || contextName.includes('트럼본')) {
      const tromboneProject = projects.find(p =>
        p.name?.toLowerCase().includes('trombone')
      );
      return tromboneProject?.id || null;
    }

    if (contextName.includes('devops') || contextName.includes('페르소나')) {
      const devopsProject = projects.find(p =>
        p.name?.toLowerCase().includes('devops')
      );
      return devopsProject?.id || null;
    }

    if (
      contextName.includes('frontend') ||
      contextName.includes('프론트엔드')
    ) {
      const frontendProject = projects.find(p =>
        p.name?.toLowerCase().includes('frontend')
      );
      return frontendProject?.id || null;
    }

    if (
      contextName.includes('backend') ||
      contextName.includes('백엔드') ||
      contextName.includes('api') ||
      contextName.includes('서버')
    ) {
      const backendProject = projects.find(p =>
        p.name?.toLowerCase().includes('backend')
      );
      return backendProject?.id || null;
    }

    // 기본적으로 첫 번째 프로젝트에 할당
    return null;
  }

  async addProject(project: Project): Promise<Project> {
    try {
      const response = await fetch(`${this.baseUrl}/projects`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: project.name,
          description: project.description,
          color: project.color,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to create project');
      }

      return await response.json();
    } catch (error) {
      throw new Error(
        `Failed to create project: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  async updateProject(
    id: string,
    updatedProject: Partial<Project>
  ): Promise<Project> {
    try {
      const response = await fetch(`${this.baseUrl}/projects/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: updatedProject.name,
          description: updatedProject.description,
          color: updatedProject.color,
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to update project ${id}`);
      }

      return await response.json();
    } catch (error) {
      throw new Error(
        `Failed to update project: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  async removeProject(id: string): Promise<void> {
    try {
      const response = await fetch(`${this.baseUrl}/projects/${id}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error(`Failed to delete project ${id}`);
      }
    } catch (error) {
      throw new Error(
        `Failed to delete project: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  async getProjectById(id: string): Promise<Project | null> {
    try {
      const response = await fetch(`${this.baseUrl}/projects/${id}`);

      if (response.status === 404) {
        return null;
      }

      if (!response.ok) {
        throw new Error(`Failed to get project ${id}`);
      }

      return await response.json();
    } catch (error) {
      throw new Error(
        `Failed to get project: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  async addContext(context: ContextItem): Promise<ContextItem> {
    // TODO: Implement API call to create a new context
    // Example implementation:
    /*
    const response = await fetch(`${this.baseUrl}/contexts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(context)
    });
    
    if (!response.ok) {
      throw new Error('Failed to create context');
    }
    
    return await response.json();
    */
    throw new Error('ApiProjectService.addContext not implemented');
  }

  async updateContext(
    id: string,
    updatedContext: Partial<ContextItem>
  ): Promise<ContextItem> {
    // TODO: Implement API call to update a context
    // Example implementation:
    /*
    const response = await fetch(`${this.baseUrl}/contexts/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(updatedContext)
    });
    
    if (!response.ok) {
      throw new Error(`Failed to update context ${id}`);
    }
    
    return await response.json();
    */
    throw new Error('ApiProjectService.updateContext not implemented');
  }

  async removeContext(id: string): Promise<void> {
    // TODO: Implement API call to delete a context
    // Example implementation:
    /*
    const response = await fetch(`${this.baseUrl}/contexts/${id}`, {
      method: 'DELETE'
    });
    
    if (!response.ok) {
      throw new Error(`Failed to delete context ${id}`);
    }
    */
    throw new Error('ApiProjectService.removeContext not implemented');
  }

  async getContextById(id: string): Promise<ContextItem | null> {
    // TODO: Implement API call to get a specific context
    // Example implementation:
    /*
    const response = await fetch(`${this.baseUrl}/contexts/${id}`);
    
    if (response.status === 404) {
      return null;
    }
    
    if (!response.ok) {
      throw new Error(`Failed to get context ${id}`);
    }
    
    return await response.json();
    */
    throw new Error('ApiProjectService.getContextById not implemented');
  }

  async getContextsByProject(projectId: string): Promise<ContextItem[]> {
    try {
      const response = await fetch(
        `${this.baseUrl}/projects/${projectId}/contexts`
      );

      if (!response.ok) {
        throw new Error(`Failed to get contexts for project ${projectId}`);
      }

      const contexts = await response.json();

      // Backend 데이터를 ContextItem으로 변환
      return contexts.map((ctx: any) => ({
        id: ctx.id,
        title: ctx.name,
        content:
          typeof ctx.content === 'string'
            ? ctx.content
            : ctx.content?.content || '',
        description: ctx.description || '',
        tags: ctx.metadata?.tags || [],
        team: ctx.metadata?.team || 'General',
        version: ctx.version,
        projectId: projectId,
        createdAt: ctx.created_at,
        updatedAt: ctx.updated_at,
      }));
    } catch (error) {
      throw new Error(
        `Failed to get contexts for project: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }
}
