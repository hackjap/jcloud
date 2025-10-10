import { Project, ContextItem } from '../types';
import { mockProjectData } from '../data/mockProjects';
import { IProjectService, ProjectData } from './types';

export class MockProjectService implements IProjectService {
  private projects: Project[] = [];
  private contexts: ContextItem[] = [];

  constructor() {
    this.projects = [...mockProjectData.projects];
    this.contexts = [...mockProjectData.contexts];
  }

  async loadProjectData(_workspaceId?: string): Promise<ProjectData> {
    // Simulate API delay
    await this.delay(100);
    
    return {
      projects: [...this.projects],
      contexts: [...this.contexts]
    };
  }

  async addProject(project: Project): Promise<Project> {
    await this.delay(50);
    
    this.projects.push(project);
    return { ...project };
  }

  async updateProject(id: string, updatedProject: Partial<Project>): Promise<Project> {
    await this.delay(50);
    
    const projectIndex = this.projects.findIndex(p => p.id === id);
    if (projectIndex === -1) {
      throw new Error(`Project with id ${id} not found`);
    }
    
    this.projects[projectIndex] = { ...this.projects[projectIndex], ...updatedProject };
    return { ...this.projects[projectIndex] };
  }

  async removeProject(id: string): Promise<void> {
    await this.delay(50);
    
    const projectIndex = this.projects.findIndex(p => p.id === id);
    if (projectIndex === -1) {
      throw new Error(`Project with id ${id} not found`);
    }
    
    this.projects.splice(projectIndex, 1);
    this.contexts = this.contexts.filter(c => c.projectId !== id);
  }

  async getProjectById(id: string): Promise<Project | null> {
    await this.delay(20);
    
    const project = this.projects.find(p => p.id === id);
    return project ? { ...project } : null;
  }

  async addContext(context: ContextItem): Promise<ContextItem> {
    await this.delay(50);
    
    this.contexts.push(context);
    return { ...context };
  }

  async updateContext(id: string, updatedContext: Partial<ContextItem>): Promise<ContextItem> {
    await this.delay(50);
    
    const contextIndex = this.contexts.findIndex(c => c.id === id);
    if (contextIndex === -1) {
      throw new Error(`Context with id ${id} not found`);
    }
    
    this.contexts[contextIndex] = { ...this.contexts[contextIndex], ...updatedContext };
    return { ...this.contexts[contextIndex] };
  }

  async removeContext(id: string): Promise<void> {
    await this.delay(50);
    
    const contextIndex = this.contexts.findIndex(c => c.id === id);
    if (contextIndex === -1) {
      throw new Error(`Context with id ${id} not found`);
    }
    
    this.contexts.splice(contextIndex, 1);
  }

  async getContextById(id: string): Promise<ContextItem | null> {
    await this.delay(20);
    
    const context = this.contexts.find(c => c.id === id);
    return context ? { ...context } : null;
  }

  async getContextsByProject(projectId: string): Promise<ContextItem[]> {
    await this.delay(30);
    
    return this.contexts
      .filter(c => c.projectId === projectId)
      .map(c => ({ ...c }));
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
