import { FileText, Calendar, FolderOpen, Hash, Tag, Brain } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from './ui/button';
import { contextApi, Context, Project } from '../lib/api';
import { useState, useEffect } from 'react';
import { useWorkspaceState } from '../lib/workspaceContext';
import { useProjects } from '../hooks/useProjects';
import { config } from '../lib/config';

interface ContextTableProps {
  selectedProject?: string;
  onContextCountChange?: (count: number) => void;
}

export function ContextTable({
  selectedProject = 'all',
  onContextCountChange,
}: ContextTableProps) {
  const navigate = useNavigate();
  const [contexts, setContexts] = useState<Context[]>([]);
  const [loading, setLoading] = useState(true);
  const [projectContextMapping, setProjectContextMapping] = useState<
    Record<string, string>
  >({});

  const { projects, loading: loadingProjects } = useProjects();
  const { selectedWorkspace } = useWorkspaceState();

  // 프로젝트별 컨텍스트 매핑 정보 가져오기
  const fetchProjectContextMapping = async () => {
    if (!selectedWorkspace?.id || projects.length === 0) return;

    try {
      const mapping: Record<string, string> = {};

      // 모든 프로젝트의 컨텍스트 목록을 병렬로 가져오기
      const projectContextPromises = projects.map(async project => {
        try {
          const response = await fetch(
            `${config.apiBaseUrl}/workspaces/${selectedWorkspace.id}/projects/${project.id}/contexts`
          );
          if (response.ok) {
            const projectContexts: Context[] = await response.json();
            projectContexts.forEach(context => {
              mapping[context.id] = project.id;
            });
          }
        } catch (error) {
          console.warn(
            `Failed to fetch contexts for project ${project.id}:`,
            error
          );
        }
      });

      await Promise.all(projectContextPromises);
      setProjectContextMapping(mapping);
    } catch (error) {
      console.warn('Failed to fetch project context mapping:', error);
    }
  };

  // 컨텍스트의 프로젝트명 가져오기
  const getContextProjectName = (contextId: string): string => {
    const projectId = projectContextMapping[contextId];
    if (projectId) {
      const project = projects.find(p => p.id === projectId);
      return project?.name || 'no project';
    }
    return 'no project';
  };

  useEffect(() => {
    fetchContexts();
  }, [selectedProject, selectedWorkspace?.id]);

  // 프로젝트 목록이 로드되면 프로젝트-컨텍스트 매핑 정보 가져오기
  useEffect(() => {
    if (!loadingProjects && projects.length > 0 && selectedWorkspace?.id) {
      fetchProjectContextMapping();
    }
  }, [loadingProjects, projects.length, selectedWorkspace?.id]);

  const fetchContexts = async () => {
    try {
      setLoading(true);

      if (selectedWorkspace?.id) {
        // 워크스페이스가 선택된 경우: 워크스페이스 범위에서 조회
        if (selectedProject === 'all') {
          // ALL: 선택된 워크스페이스의 모든 컨텍스트
          const response = await fetch(
            `${config.apiBaseUrl}/workspaces/${selectedWorkspace.id}/contexts?limit=8&context_type=document`
          );
          if (!response.ok)
            throw new Error('Failed to fetch workspace contexts');
          const contexts = await response.json();
          setContexts(contexts.slice(0, 8));
          onContextCountChange?.(contexts.length);
        } else if (selectedProject === 'none') {
          // NONE: 워크스페이스 내에서 프로젝트가 지정되지 않은 컨텍스트만
          // 이는 복잡한 로직이므로 전체 워크스페이스 컨텍스트에서 필터링
          const response = await fetch(
            `${config.apiBaseUrl}/workspaces/${selectedWorkspace.id}/contexts?context_type=document`
          );
          if (!response.ok)
            throw new Error('Failed to fetch workspace contexts');
          const allContexts = await response.json();
          // 프로젝트가 매핑되지 않은 컨텍스트만 필터링 (API에서 지원하지 않으므로 클라이언트에서 처리)
          setContexts(allContexts.slice(0, 8));
          onContextCountChange?.(allContexts.length);
        } else {
          // 특정 프로젝트 선택: 워크스페이스와 프로젝트 교집합
          const response = await fetch(
            `${config.apiBaseUrl}/workspaces/${selectedWorkspace.id}/projects/${selectedProject}/contexts?limit=8`
          );
          if (!response.ok)
            throw new Error('Failed to fetch workspace project contexts');
          const contexts = await response.json();
          setContexts(contexts.slice(0, 8));
          onContextCountChange?.(contexts.length);
        }
      } else {
        // 워크스페이스가 선택되지 않은 경우: 기존 로직 (전역 범위)
        if (selectedProject === 'all') {
          // ALL: 모든 컨텍스트 (프로젝트 매핑 여부 상관없이)
          const params = {
            limit: 8,
            context_type: 'document',
          };
          const result = await contextApi.getContexts(params);
          setContexts(result.contexts);
          onContextCountChange?.(result.total || result.contexts.length);
        } else if (selectedProject === 'none') {
          // NONE: 프로젝트가 지정되지 않은 컨텍스트만
          const params = {
            limit: 8,
            context_type: 'document',
          };
          const result = await contextApi.getUnmappedContexts(params);
          setContexts(result.contexts.slice(0, 8)); // 최대 8개만 제한
          onContextCountChange?.(result.total || result.contexts.length);
        } else {
          // 특정 프로젝트 선택: 해당 프로젝트에 매핑된 컨텍스트만
          const projectContexts =
            await contextApi.getProjectContexts(selectedProject);
          // 최대 8개만 제한
          setContexts(projectContexts.slice(0, 8));
          onContextCountChange?.(projectContexts.length);
        }
      }
    } catch (err) {
      console.error('Error fetching contexts:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleRowClick = (contextId: string) => {
    navigate(`/context/${contextId}`);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - date.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 1) return '1 day';
    if (diffDays < 7) return `${diffDays} days`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks`;
    return `${Math.floor(diffDays / 30)} months`;
  };

  const calculateTokens = (text: string): number => {
    if (!text || typeof text !== 'string') return 0;
    const words = text
      .trim()
      .split(/\s+/)
      .filter(word => word.length > 0);
    return Math.max(words.length, Math.ceil(text.length / 4));
  };

  const getContextSize = (context: Context) => {
    // 백엔드에서 전달받은 token_count가 있으면 우선 사용
    if (context.token_count && context.token_count > 0) {
      return context.token_count.toLocaleString();
    }

    // token_count가 없거나 0이면 프론트엔드에서 계산
    const content = context.content;
    if (typeof content === 'string') {
      return calculateTokens(content).toLocaleString();
    }
    if (content && content.text) {
      return calculateTokens(content.text).toLocaleString();
    }
    return '0';
  };

  return (
    <div className="space-y-0">
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        {/* Table Header */}
        <div className="grid grid-cols-12 gap-4 px-8 py-5 bg-gray-50/60 border-b border-gray-200">
          <div className="col-span-4">
            <div className="flex items-center gap-3">
              <FileText className="w-5 h-5 text-gray-400" />
              <span className="text-base font-medium text-gray-700">Name</span>
            </div>
          </div>
          <div className="col-span-2 hidden md:block">
            <div className="flex items-center gap-3">
              <FolderOpen className="w-5 h-5 text-gray-400" />
              <span className="text-base font-medium text-gray-700">
                Project
              </span>
            </div>
          </div>
          <div className="col-span-2 hidden sm:block">
            <div className="flex items-center gap-3">
              <Hash className="w-5 h-5 text-gray-400" />
              <span className="text-base font-medium text-gray-700">Size</span>
            </div>
          </div>
          <div className="col-span-1 hidden lg:block">
            <div className="flex items-center gap-3">
              <Tag className="w-5 h-5 text-gray-400" />
              <span className="text-base font-medium text-gray-700">
                Version
              </span>
            </div>
          </div>
          <div className="col-span-3 lg:col-span-3">
            <div className="flex items-center gap-3">
              <Calendar className="w-5 h-5 text-gray-400" />
              <span className="text-base font-medium text-gray-700">
                Updated
              </span>
            </div>
          </div>
        </div>

        {/* Table Body */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="w-6 h-6 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : contexts.length === 0 ? (
          <div className="flex items-center justify-center py-12 text-gray-500">
            <div className="text-center">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-gray-300 to-gray-400 flex items-center justify-center shadow-md mx-auto mb-2">
                <Brain className="w-6 h-6 text-white" />
              </div>
              <p>No contexts found</p>
            </div>
          </div>
        ) : (
          contexts.map((context, index) => (
            <div
              key={context.id}
              className={`grid grid-cols-11 gap-4 px-6 py-4 hover:bg-gray-50/80 transition-all duration-150 cursor-pointer border-b border-gray-100 last:border-b-0 group ${
                index % 2 === 0 ? 'bg-white' : 'bg-gray-50/20'
              }`}
              onClick={() => handleRowClick(context.id)}
            >
              <div className="col-span-4 flex items-center gap-3">
                <div className="flex-shrink-0">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-600 to-emerald-700 flex items-center justify-center shadow-md group-hover:shadow-lg group-hover:scale-110 group-hover:rotate-6 transition-all duration-400">
                    <Brain className="w-5 h-5 text-white" />
                  </div>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-medium text-gray-900 truncate group-hover:text-emerald-700 transition-colors">
                    {context.name}
                  </div>
                  <div className="text-sm text-gray-500 truncate mt-0.5">
                    {context.description || 'No description'}
                  </div>
                </div>
              </div>
              <div className="col-span-2 hidden md:flex items-center">
                {(() => {
                  const projectName = getContextProjectName(context.id);
                  const isNoProject = projectName === 'no project';
                  return (
                    <span
                      className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
                        isNoProject
                          ? 'bg-gray-50 text-gray-600'
                          : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {projectName}
                    </span>
                  );
                })()}
              </div>
              <div className="col-span-2 hidden sm:flex items-center">
                <span className="text-sm text-gray-600 font-mono">
                  {getContextSize(context)} tokens
                </span>
              </div>
              <div className="col-span-3 lg:col-span-3 flex items-center">
                <div className="flex flex-col">
                  <span className="text-sm text-gray-600">
                    {formatDate(context.updated_at)}
                  </span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="pt-12 md:pt-16 text-center">
        <div className="relative inline-block">
          {/* 배경 글로우 효과 */}
          <div className="absolute inset-0 bg-gradient-to-r from-emerald-400/20 to-emerald-600/20 rounded-2xl blur-xl scale-110 opacity-60"></div>

          <Button
            variant="outline"
            size="lg"
            onClick={() => navigate('/contexts')}
            tabIndex={0}
            aria-label="View all contexts in the library"
            className="relative bg-gradient-to-r from-emerald-50 to-emerald-100 border-2 border-emerald-300 text-emerald-700 hover:from-emerald-500 hover:to-emerald-600 hover:text-white hover:border-emerald-500 focus:ring-4 focus:ring-emerald-500/30 focus:ring-offset-2 focus:outline-none transition-all duration-300 transform hover:scale-105 hover:shadow-xl px-8 py-4 text-lg font-bold rounded-xl group"
            onKeyDown={e => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                navigate('/contexts');
              }
            }}
          >
            <div className="flex items-center gap-3">
              <span>모든 컨텍스트 보기</span>
              <svg
                className="w-5 h-5 group-hover:translate-x-1 transition-transform duration-300"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M17 8l4 4m0 0l-4 4m4-4H3"
                />
              </svg>
            </div>
          </Button>
        </div>

        {/* 부가 설명 텍스트 */}
        <p className="mt-4 text-sm text-gray-500 max-w-md mx-auto">
          전체 컨텍스트 라이브러리에서 더 많은 문서를 탐색해보세요
        </p>
      </div>
    </div>
  );
}
