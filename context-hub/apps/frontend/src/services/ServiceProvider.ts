import { IProjectService } from './types';
import { MockProjectService } from './MockProjectService';
import { ApiProjectService } from './ApiProjectService';

export type ServiceMode = 'mock' | 'api';

export class ServiceProvider {
  private static instance: ServiceProvider;
  private projectService: IProjectService;
  private mode: ServiceMode;

  private constructor(mode: ServiceMode = 'api') {
    this.mode = mode;
    this.projectService = this.createProjectService(mode);
  }

  static getInstance(): ServiceProvider {
    if (!ServiceProvider.instance) {
      const mode = (import.meta.env.VITE_SERVICE_MODE as ServiceMode) || 'api';
      ServiceProvider.instance = new ServiceProvider(mode);
    }
    return ServiceProvider.instance;
  }

  static setMode(mode: ServiceMode): void {
    if (ServiceProvider.instance) {
      ServiceProvider.instance.switchMode(mode);
    } else {
      ServiceProvider.instance = new ServiceProvider(mode);
    }
  }

  getProjectService(): IProjectService {
    return this.projectService;
  }

  getMode(): ServiceMode {
    return this.mode;
  }

  private switchMode(mode: ServiceMode): void {
    if (this.mode !== mode) {
      this.mode = mode;
      this.projectService = this.createProjectService(mode);
    }
  }

  private createProjectService(mode: ServiceMode): IProjectService {
    switch (mode) {
      case 'api':
        // Rely on unified configuration: ApiProjectService resolves
        // base URL from VITE_API_BASE_URL or falls back to '/api/v1'.
        return new ApiProjectService();
      case 'mock':
      default:
        return new MockProjectService();
    }
  }
}

// Convenience functions for easy access
export const getProjectService = (): IProjectService => {
  return ServiceProvider.getInstance().getProjectService();
};

export const setServiceMode = (mode: ServiceMode): void => {
  ServiceProvider.setMode(mode);
};

export const getServiceMode = (): ServiceMode => {
  return ServiceProvider.getInstance().getMode();
};
