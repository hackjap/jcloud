import { Project, ContextItem } from '../types';

const mockProjects: Project[] = [
  {
    id: 'proj-001',
    name: 'Context Hub',
    description: '지능형 지식 베이스 시스템',
    team: 'Platform Team',
    createdAt: '2024-01-15T09:00:00Z',
    updatedAt: '2024-08-06T12:30:00Z'
  },
  {
    id: 'proj-002', 
    name: 'AI Manager',
    description: 'AI 협업 도구 플랫폼',
    team: 'AI Team',
    createdAt: '2024-02-01T10:15:00Z',
    updatedAt: '2024-08-05T16:45:00Z'
  },
  {
    id: 'proj-003',
    name: 'CurioBox',
    description: '지능형 스크랩 서비스',
    team: 'Product Team',
    createdAt: '2024-03-10T14:20:00Z',
    updatedAt: '2024-08-04T11:30:00Z'
  }
];

const mockContexts: ContextItem[] = [
  {
    id: 'ctx-001',
    title: 'FastAPI 백엔드 아키텍처',
    content: '# FastAPI 백엔드 아키텍처\n\n## 개요\nContext Hub의 백엔드는 FastAPI를 사용하여 구축되었습니다...',
    tags: ['backend', 'fastapi', 'architecture'],
    team: 'Platform Team',
    version: '1.0.0',
    projectId: 'proj-001',
    projectName: 'Context Hub',
    createdAt: '2024-01-20T09:00:00Z',
    updatedAt: '2024-08-06T10:00:00Z'
  },
  {
    id: 'ctx-002',
    title: 'React 프론트엔드 구조',
    content: '# React 프론트엔드 구조\n\n## 컴포넌트 구성\n프론트엔드는 React와 TypeScript로 구성되어 있습니다...',
    tags: ['frontend', 'react', 'typescript'],
    team: 'Platform Team', 
    version: '1.0.0',
    projectId: 'proj-001',
    projectName: 'Context Hub',
    createdAt: '2024-01-25T11:30:00Z',
    updatedAt: '2024-08-05T15:20:00Z'
  },
  {
    id: 'ctx-003',
    title: 'Supabase 데이터베이스 스키마',
    content: '# Supabase 데이터베이스 스키마\n\n## 테이블 구조\n데이터베이스는 Supabase PostgreSQL을 사용합니다...',
    tags: ['database', 'supabase', 'schema'],
    team: 'Platform Team',
    version: '1.0.0',
    projectId: 'proj-001',
    projectName: 'Context Hub',
    createdAt: '2024-02-05T13:45:00Z',
    updatedAt: '2024-08-04T09:15:00Z'
  },
  {
    id: 'ctx-004',
    title: 'MCP 프로토콜 구현',
    content: '# MCP 프로토콜 구현\n\n## 개요\nModel Context Protocol을 통한 AI 서비스 연동...',
    tags: ['mcp', 'ai', 'protocol'],
    team: 'AI Team',
    version: '1.0.0',
    projectId: 'proj-002',
    projectName: 'AI Manager',
    createdAt: '2024-02-10T08:30:00Z',
    updatedAt: '2024-08-06T14:00:00Z'
  },
  {
    id: 'ctx-005',
    title: '프롬프트 관리 시스템',
    content: '# 프롬프트 관리 시스템\n\n## 기능\n팀별 프롬프트 버전 관리 및 공유 시스템...',
    tags: ['prompt', 'management', 'team'],
    team: 'AI Team',
    version: '1.1.0',
    projectId: 'proj-002',
    projectName: 'AI Manager',
    createdAt: '2024-02-20T16:00:00Z',
    updatedAt: '2024-08-05T12:45:00Z'
  },
  {
    id: 'ctx-006',
    title: '웹 콘텐츠 스크래핑 엔진',
    content: '# 웹 콘텐츠 스크래핑 엔진\n\n## 기술 스택\n자동 콘텐츠 수집 및 분류 시스템...',
    tags: ['scraping', 'automation', 'content'],
    team: 'Product Team',
    version: '2.0.0',
    projectId: 'proj-003',
    projectName: 'CurioBox',
    createdAt: '2024-03-15T10:20:00Z',
    updatedAt: '2024-08-06T08:30:00Z'
  },
  {
    id: 'ctx-007',
    title: 'AI 자동 분류 알고리즘',
    content: '# AI 자동 분류 알고리즘\n\n## 머신러닝 모델\n수집된 콘텐츠를 자동으로 카테고리화하는 시스템...',
    tags: ['ai', 'classification', 'ml'],
    team: 'Product Team',
    version: '1.5.0',
    projectId: 'proj-003',
    projectName: 'CurioBox',
    createdAt: '2024-04-01T12:15:00Z',
    updatedAt: '2024-08-04T17:20:00Z'
  },
  {
    id: 'ctx-008',
    title: '사용자 인증 및 권한 관리',
    content: '# 사용자 인증 및 권한 관리\n\n## JWT 토큰 기반 인증\n보안 인증 시스템 구현...',
    tags: ['auth', 'security', 'jwt'],
    team: 'Platform Team',
    version: '1.0.0',
    projectId: 'proj-001',
    projectName: 'Context Hub',
    createdAt: '2024-01-30T15:00:00Z',
    updatedAt: '2024-08-06T11:45:00Z'
  }
];

export const mockProjectData = {
  projects: mockProjects,
  contexts: mockContexts
};