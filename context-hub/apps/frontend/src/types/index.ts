export interface Library {
  id: string;
  name: string;
  source: string;
  tokens: string;
  snippets: string;
  update: string;
  status: 'completed' | 'pending';
}

export interface Document {
  id: string;
  title: string;
  content: string;
  tags: string[];
  team: string;
  version: string;
  createdAt: string;
  updatedAt: string;
}

export interface SearchResult {
  id: string;
  title: string;
  content: string;
  score: number;
  source: string;
}

export interface Project {
  id: string;
  name: string;
  description?: string;
  team?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ContextItem {
  id: string;
  title: string;
  content: string;
  description: string;
  tags: string[];
  team: string;
  version: string;
  projectId: string;
  projectName: string;
  createdAt: string;
  updatedAt: string;
}

export interface GroupedContexts {
  [projectId: string]: {
    project: Project;
    contexts: ContextItem[];
  };
}
