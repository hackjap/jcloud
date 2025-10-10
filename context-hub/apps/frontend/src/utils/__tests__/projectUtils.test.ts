import { groupByProject, getProjectStatistics, searchContextsInProject, getContextsByTags } from '../projectUtils';
import { Project, ContextItem } from '../../types';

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
  }
];

const mockContexts: ContextItem[] = [
  {
    id: 'ctx-001',
    title: 'FastAPI 백엔드 아키텍처',
    content: '# FastAPI 백엔드 아키텍처\n\n## 개요\nContext Hub의 백엔드는...',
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
    content: '# React 프론트엔드 구조\n\n## 컴포넌트 구성\n프론트엔드는...',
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
    title: 'MCP 프로토콜 구현',
    content: '# MCP 프로토콜 구현\n\n## 개요\nModel Context Protocol을...',
    tags: ['mcp', 'ai', 'protocol'],
    team: 'AI Team',
    version: '1.0.0',
    projectId: 'proj-002',
    projectName: 'AI Manager',
    createdAt: '2024-02-10T08:30:00Z',
    updatedAt: '2024-08-06T14:00:00Z'
  }
];

describe('projectUtils', () => {
  describe('groupByProject', () => {
    test('should_group_contexts_by_project_when_valid_data_provided', () => {
      const result = groupByProject(mockProjects, mockContexts);
      
      expect(Object.keys(result)).toHaveLength(2);
      expect(result['proj-001']).toBeDefined();
      expect(result['proj-002']).toBeDefined();
      
      expect(result['proj-001'].project).toEqual(mockProjects[0]);
      expect(result['proj-001'].contexts).toHaveLength(2);
      expect(result['proj-002'].contexts).toHaveLength(1);
    });

    test('should_sort_contexts_by_updated_date_when_grouping', () => {
      const result = groupByProject(mockProjects, mockContexts);
      
      const proj001Contexts = result['proj-001'].contexts;
      expect(proj001Contexts[0].updatedAt).toBe('2024-08-06T10:00:00Z');
      expect(proj001Contexts[1].updatedAt).toBe('2024-08-05T15:20:00Z');
    });

    test('should_handle_empty_contexts_when_no_contexts_for_project', () => {
      const emptyContexts: ContextItem[] = [];
      const result = groupByProject(mockProjects, emptyContexts);
      
      expect(result['proj-001'].contexts).toHaveLength(0);
      expect(result['proj-002'].contexts).toHaveLength(0);
    });

    test('should_handle_orphaned_contexts_when_project_not_exists', () => {
      const orphanedContext: ContextItem = {
        ...mockContexts[0],
        projectId: 'non-existent-project'
      };
      
      const result = groupByProject(mockProjects, [orphanedContext]);
      
      expect(result['proj-001'].contexts).toHaveLength(0);
      expect(result['proj-002'].contexts).toHaveLength(0);
      expect(result['non-existent-project']).toBeUndefined();
    });
  });

  describe('getProjectStatistics', () => {
    test('should_calculate_project_statistics_when_grouped_contexts_provided', () => {
      const grouped = groupByProject(mockProjects, mockContexts);
      const stats = getProjectStatistics(grouped);
      
      expect(stats).toHaveLength(2);
      
      const contextHubStats = stats.find(s => s.projectId === 'proj-001');
      expect(contextHubStats?.contextCount).toBe(2);
      expect(contextHubStats?.teams).toContain('Platform Team');
      expect(contextHubStats?.tags).toContain('backend');
      expect(contextHubStats?.tags).toContain('frontend');
    });

    test('should_use_project_updated_time_when_no_contexts_exist', () => {
      const emptyGrouped = groupByProject(mockProjects, []);
      const stats = getProjectStatistics(emptyGrouped);
      
      const contextHubStats = stats.find(s => s.projectId === 'proj-001');
      expect(contextHubStats?.lastUpdated).toBe('2024-08-06T12:30:00Z');
    });
  });

  describe('searchContextsInProject', () => {
    test('should_find_contexts_by_title_when_search_term_matches', () => {
      const grouped = groupByProject(mockProjects, mockContexts);
      const results = searchContextsInProject(grouped, 'proj-001', 'FastAPI');
      
      expect(results).toHaveLength(1);
      expect(results[0].title).toBe('FastAPI 백엔드 아키텍처');
    });

    test('should_find_contexts_by_content_when_search_term_matches', () => {
      const grouped = groupByProject(mockProjects, mockContexts);
      const results = searchContextsInProject(grouped, 'proj-001', '컴포넌트');
      
      expect(results).toHaveLength(1);
      expect(results[0].title).toBe('React 프론트엔드 구조');
    });

    test('should_find_contexts_by_tags_when_search_term_matches', () => {
      const grouped = groupByProject(mockProjects, mockContexts);
      const results = searchContextsInProject(grouped, 'proj-001', 'react');
      
      expect(results).toHaveLength(1);
      expect(results[0].tags).toContain('react');
    });

    test('should_return_all_contexts_when_search_term_empty', () => {
      const grouped = groupByProject(mockProjects, mockContexts);
      const results = searchContextsInProject(grouped, 'proj-001', '');
      
      expect(results).toHaveLength(2);
    });

    test('should_return_empty_array_when_project_not_found', () => {
      const grouped = groupByProject(mockProjects, mockContexts);
      const results = searchContextsInProject(grouped, 'non-existent', 'search');
      
      expect(results).toHaveLength(0);
    });
  });

  describe('getContextsByTags', () => {
    test('should_return_contexts_matching_tags_when_tags_provided', () => {
      const grouped = groupByProject(mockProjects, mockContexts);
      const results = getContextsByTags(grouped, ['backend']);
      
      expect(results).toHaveLength(1);
      expect(results[0].tags).toContain('backend');
    });

    test('should_return_contexts_matching_any_tag_when_multiple_tags_provided', () => {
      const grouped = groupByProject(mockProjects, mockContexts);
      const results = getContextsByTags(grouped, ['backend', 'ai']);
      
      expect(results).toHaveLength(2);
    });

    test('should_return_empty_array_when_no_tags_provided', () => {
      const grouped = groupByProject(mockProjects, mockContexts);
      const results = getContextsByTags(grouped, []);
      
      expect(results).toHaveLength(0);
    });
  });
});