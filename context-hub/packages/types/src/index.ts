/**
 * Context Hub - Shared Types
 * 
 * Common TypeScript types shared between frontend and backend
 */

// API Response Types
export type ApiResponse<T = any> = {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export type PaginatedResponse<T> = ApiResponse<T[]> & {
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// Error Types
export type ApiError = {
  code: string;
  message: string;
  details?: Record<string, any>;
}

// Document Types
export type Document = {
  id: string;
  title: string;
  content: string;
  type: DocumentType;
  version: string;
  tags: string[];
  team?: string;
  filePath: string;
  createdAt: Date;
  updatedAt: Date;
}

export enum DocumentType {
  MARKDOWN = 'markdown',
  PDF = 'pdf',
  HTML = 'html',
  TEXT = 'text'
}

// Context Types
export type Context = {
  id: string;
  type: ContextType;
  data: Record<string, any>;
  sessionId?: string;
  userId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export enum ContextType {
  DOCUMENT = 'document',
  SESSION = 'session',
  USER = 'user'
}

// Q&A Types
export type QARequest = {
  question: string;
  contextId?: string;
  sessionId?: string;
}

export type QAResponse = {
  answer: string;
  sources: DocumentSource[];
  confidence: number;
  sessionId: string;
}

export type DocumentSource = {
  documentId: string;
  title: string;
  excerpt: string;
  relevanceScore: number;
  url?: string;
}

// Health Check Types
export type HealthCheck = {
  status: 'healthy' | 'unhealthy';
  message: string;
  timestamp?: Date;
}

// Frontend Specific Types
export type NavigationItem = {
  name: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  current?: boolean;
}

export type DashboardStats = {
  totalUsers: number;
  totalDocuments: number;
  activeSessions: number;
  storageUsed: number;
  documentsThisMonth: number;
  documentsLastMonth: number;
}

export type SystemHealth = {
  status: 'healthy' | 'unhealthy';
  uptime: string;
  lastBackup: string;
  nextBackup: string;
}

export type ActivityLog = {
  id: number;
  action: string;
  user: string;
  document: string;
  time: string;
}

export type ChartData = {
  name: string;
  documents: number;
  users: number;
}

// Form Types
export type DocumentFormData = {
  title: string;
  content: string;
  type: DocumentType;
  tags: string[];
  team?: string;
  version: string;
  file?: File;
}

// Search Types
export type SearchFilters = {
  query?: string;
  tags?: string[];
  team?: string;
  type?: DocumentType;
  dateFrom?: Date;
  dateTo?: Date;
}

export type SearchResult = {
  documents: Document[];
  total: number;
  page: number;
  hasNext: boolean;
} 