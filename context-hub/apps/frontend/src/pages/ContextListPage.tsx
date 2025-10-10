import { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Filter,
  SortAsc,
  SortDesc,
  FolderOpen,
  Hash,
  Calendar,
  Tag,
  Check,
  Grid3X3,
  List,
  ChevronDown,
  BookOpen,
  Brain,
  Plus,
  Search,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '../components/ui/button';
import { FilterButton } from '../components/ui/filter-button';
import { ActionButton } from '../components/ui/action-button';

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '../components/ui/popover';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '../components/ui/command';
import { Separator } from '../components/ui/separator';
import { ContextActionButtons } from '../components/ContextActionButtons';
import {
  EmptyContexts,
  NoSearchResults,
  EmptyProjectContexts,
  EmptyFilteredContexts,
} from '../components/EmptyState';

import {
  ContextCardGridSkeleton,
  ContextTableSkeleton,
  PaginationSkeleton,
  HeaderFiltersSkeleton,
} from '../components/SkeletonLoader';
import { contextApi, Context } from '../lib/api';
import { config } from '../lib/config';
import { useProjects } from '../hooks/useProjects';
import { toast } from 'sonner';
import { useWorkspaceState } from '../lib/workspaceContext';

// 상수 정의
const PAGE_SIZE = 12;

// 동적 정렬 그리드 애니메이션 설정 (단순하고 부드러운 효과)
const ANIMATION_CONFIG = {
  duration: 0.3, // 빠른 전환 속도
  staggerDelay: 0.03, // 카드 간 딜레이
  containerDelay: 0.05, // 컨테이너 딜레이
  hoverDuration: 0.15, // 호버 애니메이션 지속시간
};

// 프로젝트별 고유 색상 생성 함수 (GraphViewPage와 동일)
function getProjectColor(projectId) {
  // 해시 계산
  let hash = 0;
  for (let i = 0; i < projectId.length; i++) {
    hash = projectId.charCodeAt(i) + ((hash << 5) - hash);
  }
  // 골든 앵글(137.508°) 이용해 색상 고르게 분산
  const hue = (Math.abs(hash) * 137.508) % 360;
  const saturation = 65; // 생동감 있는 채도
  const lightness = 50; // 가독성 좋은 명도
  return `hsl(${hue}deg ${saturation}% ${lightness}%)`;
}

export function ContextListPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [contexts, setContexts] = useState<Context[]>([]);
  const [loading, setLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [showUpdateSkeleton, setShowUpdateSkeleton] = useState(false);

  // 현재 임베딩 중인 컨텍스트 ID들 추적
  const [embeddingContexts, setEmbeddingContexts] = useState<Set<string>>(
    new Set()
  );
  const statusPollRef = useRef<number | null>(null);
  const updateSkeletonTimer = useRef<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hasInitialLoad, setHasInitialLoad] = useState(false);
  const [searchQuery, setSearchQuery] = useState(
    searchParams.get('search') || ''
  );
  // 검색 입력 참조 (프로젝트 관리 화면과 동일 UI로 이동)
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalContexts, setTotalContexts] = useState(0);
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const [tagFilter, setTagFilter] = useState<string[]>([]);
  const [availableTags, setAvailableTags] = useState<string[]>([]);

  // 프로젝트 관련 상태 - URL 파라미터에서 초기화
  const [selectedProject, setSelectedProject] = useState<string>(
    searchParams.get('project') || 'all'
  );
  const [isProjectFilterOpen, setIsProjectFilterOpen] = useState(false);

  // 뷰 모드 상태 (localStorage에서 초기화)
  const [viewMode, setViewMode] = useState<'table' | 'card'>(() => {
    const saved = localStorage.getItem('context-list-view-mode');
    return (saved as 'table' | 'card') || 'card';
  });

  const { projects, loading: loadingProjects } = useProjects();
  const { selectedWorkspace } = useWorkspaceState();

  // 프로젝트별 컨텍스트 매핑 정보 (contextId -> projectId)
  const [projectContextMapping, setProjectContextMapping] = useState<
    Record<string, string>
  >({});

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
      return project?.name || 'none';
    }
    return 'none';
  };

  // 워크스페이스가 변경되면 모든 페이지에서 프로젝트 페이지로 이동하는 정책에 맞춤
  // (이 페이지에서는 브레드크럼 선택 시 이동이 누락되어 있어 보완)
  const prevWorkspaceIdRef = useRef<string | null>(
    selectedWorkspace?.id || null
  );
  useEffect(() => {
    const prevId = prevWorkspaceIdRef.current;
    const nextId = selectedWorkspace?.id || null;
    // 초기 마운트 시에는 이동하지 않고, 이후 워크스페이스가 실제로 변경된 경우에만 이동
    if (prevId !== null && nextId && nextId !== prevId) {
      navigate('/projects');
    }
    prevWorkspaceIdRef.current = nextId;
  }, [selectedWorkspace?.id, navigate]);

  // URL 파라미터 변경 감지 (헤더에서 검색할 때, 프로젝트 필터링)
  useEffect(() => {
    const urlSearchQuery = searchParams.get('search') || '';
    const urlProjectFilter = searchParams.get('project') || 'all';

    if (urlSearchQuery !== searchQuery) {
      setSearchQuery(urlSearchQuery);
      setCurrentPage(1); // 새로운 검색 시 첫 페이지로 이동
    }

    if (urlProjectFilter !== selectedProject) {
      setSelectedProject(urlProjectFilter);
      setCurrentPage(1); // 새로운 프로젝트 필터 시 첫 페이지로 이동
    }
  }, [searchParams]);

  // 워크스페이스 변경 시: 프로젝트 필터를 'all'로 리셋하고 해당 워크스페이스의 컨텍스트를 재로딩
  useEffect(() => {
    // 워크스페이스가 실제로 변경된 경우에만 리셋
    const prevId = prevWorkspaceIdRef.current;
    const nextId = selectedWorkspace?.id || null;

    if (prevId !== null && nextId && nextId !== prevId) {
      // 실제 워크스페이스 변경 시에만 All 필터로 초기화하여 충돌을 방지
      setSelectedProject('all');
      setTagFilter([]);
      setCurrentPage(1);
      // 이전 목록을 즉시 비워 애니메이션 충돌 방지 후 재로딩 유도
      setContexts([]);
      setLoading(true);
      setIsUpdating(true);
      setError(null);
      // URL의 project 파라미터도 동기화하여 불일치 방지
      setSearchParams(prev => {
        const next = new URLSearchParams(prev);
        next.set('project', 'all');
        return next;
      });
    }
    // 검색어는 유지하되, 이후 fetchContexts가 워크스페이스 스코프로 필터링 처리
  }, [selectedWorkspace?.id]);

  // (드롭다운 제거로 하이라이트/프리뷰 로직 삭제)

  // (드롭다운 프리뷰 제거)

  // 검색 실행 (목록 필터링)
  const handleSearchSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const q = searchQuery.trim();
    const next = new URLSearchParams(searchParams);
    if (q) next.set('search', q);
    else next.delete('search');
    next.set('page', '1');

    // 현재 선택된 프로젝트 필터를 URL에 명시적으로 유지
    // 검색 과정에서 프로젝트 필터가 초기화되지 않도록 보호
    if (selectedProject !== 'all') {
      next.set('project', selectedProject);
    }

    setSearchParams(next);
    setCurrentPage(1);
    // 드롭다운 제거
  };

  // 입력 변경
  const handleSearchInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchQuery(value);
    // 드롭다운 제거
  };

  // 엔터 제출만 처리
  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') handleSearchSubmit();
  };

  // (드롭다운 선택 이동 제거)

  // (프리뷰 디바운스 제거)

  // 태그 목록 가져오기 (워크스페이스 변경 시 최신화)
  useEffect(() => {
    let cancelled = false;
    const fetchAvailableTags = async () => {
      try {
        const tags = selectedWorkspace?.id
          ? await contextApi.getWorkspaceTags(selectedWorkspace.id)
          : await contextApi.getAvailableTags();
        if (!cancelled) setAvailableTags(tags);
      } catch (err) {
        console.error('Failed to fetch available tags:', err);
        if (!cancelled) setAvailableTags([]);
      }
    };

    fetchAvailableTags();
    return () => {
      cancelled = true;
    };
  }, [selectedWorkspace?.id]);

  // 프로젝트 목록은 useProjects 훅에서 자동으로 가져옴

  // 프로젝트 목록 로드 후 선택된 프로젝트 유효성 검사
  useEffect(() => {
    if (!loadingProjects && projects.length > 0) {
      // 선택된 프로젝트가 존재하지 않는 경우 'all'로 변경
      if (selectedProject !== 'all') {
        const projectExists = projects.some(
          project => project.id === selectedProject
        );
        if (!projectExists) {
          setSelectedProject('all');
          setCurrentPage(1);
          setError(null);
        }
      }
    }
  }, [projects, loadingProjects, selectedProject]);

  // 선택된 프로젝트가 보이도록 스크롤 조정
  useEffect(() => {
    if (selectedProject && selectedProject !== 'all') {
      const container = document.getElementById('project-tabs-container');
      const selectedButton = document.querySelector(
        `[data-project-id="${selectedProject}"]`
      );

      if (container && selectedButton) {
        const containerRect = container.getBoundingClientRect();
        const buttonRect = selectedButton.getBoundingClientRect();

        // 버튼이 컨테이너 밖에 있으면 스크롤
        if (
          buttonRect.left < containerRect.left ||
          buttonRect.right > containerRect.right
        ) {
          selectedButton.scrollIntoView({
            behavior: 'smooth',
            block: 'nearest',
            inline: 'center',
          });
        }
      }
    }
  }, [selectedProject, projects]);

  // 목록 조회 (의존성 최적화)
  // searchQuery 대신 URL의 검색 파라미터를 직접 사용하여 입력과 실행을 분리
  const urlSearchQuery = searchParams.get('search') || '';
  useEffect(() => {
    // 첫 로드인지 확인 (contexts가 비어있으면 첫 로드로 간주)
    const isFirstLoad = contexts.length === 0;
    fetchContexts(isFirstLoad);
  }, [
    currentPage,
    sortOrder,
    tagFilter,
    urlSearchQuery,
    selectedProject,
    selectedWorkspace?.id,
  ]);

  // 프로젝트 목록이 로드되면 프로젝트-컨텍스트 매핑 정보 가져오기
  useEffect(() => {
    if (!loadingProjects && projects.length > 0 && selectedWorkspace?.id) {
      fetchProjectContextMapping();
    }
  }, [loadingProjects, projects.length, selectedWorkspace?.id]);

  // 프로젝트 필터 변경 시 즉시 새로고침 (컨텍스트 선택에서 이미 처리되므로 제거)

  // 요청이 뒤섞여 최신 결과가 덮어씌워지지 않는 문제를 방지하기 위한 요청 ID
  const latestRequestIdRef = useRef(0);

  const fetchContexts = async (isInitialLoad = false) => {
    const requestId = ++latestRequestIdRef.current;
    const currentSearchQuery = searchParams.get('search') || '';

    try {
      // 초기 로드가 아닌 경우(정렬, 필터링) 로딩 상태를 가볍게 처리
      if (isInitialLoad || contexts.length === 0) {
        setLoading(true);
        setContexts([]);
      } else {
        // 기존 데이터가 있는 상태에서 업데이트하는 경우
        setIsUpdating(true);
      }
      setError(null);

      // 검색어가 있으면 search API 사용, 없으면 일반 목록 API 사용
      if (currentSearchQuery.trim()) {
        try {
          // HeroSection과 동일한 GET /search API 사용
          const params = new URLSearchParams({
            q: currentSearchQuery.trim(),
            limit: '20',
          });

          // 워크스페이스가 선택되어 있으면 workspace_id 파라미터 추가
          if (selectedWorkspace?.id) {
            params.set('workspace_id', selectedWorkspace.id);
          }

          const response = await fetch(
            `${config.apiBaseUrl}/search?${params.toString()}`
          );

          if (!response.ok) {
            console.warn(
              'Search API response not ok:',
              response.status,
              response.statusText
            );
            setContexts([]);
            setTotalContexts(0);
            setTotalPages(0);
            return;
          }

          // Content-Type 확인 (HeroSection과 동일한 검증)
          const contentType = response.headers.get('content-type');
          if (!contentType || !contentType.includes('application/json')) {
            console.warn('Search API returned non-JSON response:', contentType);
            setContexts([]);
            setTotalContexts(0);
            setTotalPages(0);
            return;
          }

          const data = await response.json();
          if (data.success && data.results) {
            // 검색 결과를 Context 형식으로 변환
            const contextResults: Context[] = data.results.map(
              (result: any) => ({
                id: result.id,
                name: result.title || result.name || 'Unknown',
                description: result.description || '',
                content: '', // 검색 결과에는 content가 포함되지 않음
                context_type: result.context_type || 'document',
                version: result.version || '1.0.0',
                is_active: true,
                metadata: result.metadata || {},
                token_count: result.token_count || 0, // 이제 백엔드에서 제대로 전달됨
                created_at: result.created_at || new Date().toISOString(),
                updated_at: result.updated_at || new Date().toISOString(),
                created_by: result.created_by || null,
                updated_by: result.updated_by || null,
                document_ids: result.document_ids || [],
                session_id: result.session_id || null,
                user_id: result.user_id || null,
                team: result.team || null,
                // 백엔드가 제공하면 그대로 사용, 없으면 processing으로 초기화
                embedding_status: (result.embedding_status ||
                  'processing') as any,
                embedding_error: result.embedding_error || null,
              })
            );

            // 워크스페이스가 바뀌는 중 이전 응답이 뒤늦게 도착하면 무시
            if (requestId !== latestRequestIdRef.current) return;

            // 클라이언트 측 필터링 적용 (프로젝트 및 태그 필터)
            let filteredResults = contextResults;

            // 프로젝트 필터 적용
            if (selectedProject && selectedProject !== 'all') {
              // 전체 프로젝트 컨텍스트 목록을 가져와서 해당 프로젝트에 속하는지 확인
              try {
                let projectContexts: Context[];

                if (selectedWorkspace?.id) {
                  // 워크스페이스 및 프로젝트 베이스로 컨텍스트 가져오기
                  const response = await fetch(
                    `${config.apiBaseUrl}/workspaces/${selectedWorkspace.id}/projects/${selectedProject}/contexts`
                  );
                  projectContexts = response.ok ? await response.json() : [];
                } else {
                  // 전체 프로젝트 컨텍스트 가져오기
                  projectContexts =
                    await contextApi.getProjectContexts(selectedProject);
                }

                // 다시 한 번 최신 요청인지 확인 (비동기 API 호출 후)
                if (requestId !== latestRequestIdRef.current) return;

                const projectContextIds = new Set(
                  projectContexts.map(ctx => ctx.id)
                );
                filteredResults = filteredResults.filter(ctx =>
                  projectContextIds.has(ctx.id)
                );
              } catch (err) {
                console.warn('프로젝트 컨텍스트 검증 실패:', err);
                // 프로젝트 필터 실패 시 검색 결과 유지하고 상태 변경 방지
                // 에러가 발생해도 기존 선택된 프로젝트 상태는 그대로 유지
              }
            }

            // 태그 필터 적용
            if (tagFilter.length > 0) {
              filteredResults = filteredResults.filter(context => {
                const contextTags = context.metadata?.tags || [];
                return tagFilter.some(tag => contextTags.includes(tag));
              });
            }

            // 페이지네이션을 클라이언트 사이드에서 처리
            const startIndex = (currentPage - 1) * PAGE_SIZE;
            const endIndex = startIndex + PAGE_SIZE;
            const paginatedResults = filteredResults.slice(
              startIndex,
              endIndex
            );

            // 워크스페이스가 바뀌는 중 이전 응답이 뒤늦게 도착하면 무시
            if (requestId !== latestRequestIdRef.current) return;
            setContexts(paginatedResults);
            setTotalContexts(filteredResults.length);
            setTotalPages(Math.ceil(filteredResults.length / PAGE_SIZE));
            setListVersion(v => v + 1);
          } else {
            if (requestId !== latestRequestIdRef.current) return;
            setContexts([]);
            setTotalContexts(0);
            setTotalPages(0);
          }
        } catch (error) {
          console.error('Search API error:', error);
          if (requestId !== latestRequestIdRef.current) return;
          setContexts([]);
          setTotalContexts(0);
          setTotalPages(0);
        }
      } else {
        // 프로젝트별 필터링 로직
        if (selectedWorkspace?.id) {
          const limitPerPage = 100; // FastAPI limit
          let filtered: Context[] = [];

          if (selectedProject !== 'all') {
            // 단일 API로 워크스페이스 ∩ 프로젝트 교집합을 직접 조회
            let skip = 0;
            const collected: Context[] = [];
            while (skip <= 2000) {
              const url = `${config.apiBaseUrl}/workspaces/${selectedWorkspace.id}/projects/${selectedProject}/contexts?skip=${skip}&limit=${limitPerPage}`;
              const res = await fetch(url);
              if (!res.ok)
                throw new Error('Failed to fetch workspace project contexts');
              const page: Context[] = await res.json();
              collected.push(...page);
              if (page.length < limitPerPage) break;
              skip += limitPerPage;
            }
            filtered = collected;
          } else {
            // All: 워크스페이스 전체 컨텍스트 수집
            const wsUrlBase = `${config.apiBaseUrl}/workspaces/${selectedWorkspace.id}`;
            let skip = 0;
            const wsContexts: Context[] = [];
            while (skip <= 2000) {
              const wsRes = await fetch(
                `${wsUrlBase}/contexts?skip=${skip}&limit=${limitPerPage}`
              );
              if (!wsRes.ok)
                throw new Error('Failed to fetch workspace contexts');
              const page: Context[] = await wsRes.json();
              wsContexts.push(...page);
              if (page.length < limitPerPage) break; // 마지막 페이지
              skip += limitPerPage;
            }
            filtered = wsContexts;
          }

          if (tagFilter.length > 0) {
            filtered = filtered.filter(context =>
              tagFilter.some(tag =>
                (context as any).metadata?.tags?.includes(tag)
              )
            );
          }

          const startIndex = (currentPage - 1) * PAGE_SIZE;
          const endIndex = startIndex + PAGE_SIZE;
          // 최신 요청만 반영
          if (requestId !== latestRequestIdRef.current) return;
          setTotalContexts(filtered.length);
          setTotalPages(Math.ceil(filtered.length / PAGE_SIZE));
          setContexts(filtered.slice(startIndex, endIndex));
          setListVersion(v => v + 1);
        } else {
          // 글로벌 처리(기존 로직 유지)
          if (selectedProject === 'all') {
            const params = {
              skip: (currentPage - 1) * PAGE_SIZE,
              limit: PAGE_SIZE,
              tags: tagFilter.length === 0 ? undefined : tagFilter.join(','),
            };
            const result = await contextApi.getContexts(params);
            if (requestId !== latestRequestIdRef.current) return;
            setContexts(result.contexts);
            setTotalContexts(result.total);
            setTotalPages(Math.ceil(result.total / PAGE_SIZE));
            setListVersion(v => v + 1);
          } else {
            const projectContexts =
              await contextApi.getProjectContexts(selectedProject);
            let filteredContexts = projectContexts;
            if (tagFilter.length > 0) {
              filteredContexts = filteredContexts.filter(context =>
                tagFilter.some(tag =>
                  (context as any).metadata?.tags?.includes(tag)
                )
              );
            }
            const startIndex = (currentPage - 1) * PAGE_SIZE;
            const endIndex = startIndex + PAGE_SIZE;
            if (requestId !== latestRequestIdRef.current) return;
            setContexts(filteredContexts.slice(startIndex, endIndex));
            setTotalContexts(filteredContexts.length);
            setTotalPages(Math.ceil(filteredContexts.length / PAGE_SIZE));
            setListVersion(v => v + 1);
          }
        }
      }
    } catch (err) {
      console.error('Error fetching contexts:', err);

      // 404 에러이고 특정 프로젝트를 조회하고 있는 경우 'all'로 리다이렉션
      if (
        err instanceof Error &&
        (err.message.includes('404') ||
          err.message.includes('not found') ||
          err.message.includes('찾을 수 없습니다')) &&
        selectedProject !== 'all'
      ) {
        setSelectedProject('all');
        setCurrentPage(1);
        setError(null);
        return; // 에러를 설정하지 않고 함수 종료
      }

      setError(err instanceof Error ? err.message : 'Failed to fetch contexts');
    } finally {
      // 로딩 상태는 항상 false로 설정 (초기 로드든 업데이트든)
      setLoading(false);
      setIsUpdating(false);

      // 첫 로드 완료 표시
      if (!hasInitialLoad) {
        setHasInitialLoad(true);
      }
    }
  };

  // 임베딩 중인 컨텍스트들만 상태 폴링
  const tickEmbeddingStatusPolling = async () => {
    if (embeddingContexts.size === 0) {
      stopEmbeddingPolling();
      return;
    }

    try {
      const results = await Promise.allSettled(
        Array.from(embeddingContexts).map(id =>
          contextApi.getEmbeddingStatus(id)
        )
      );

      const completedContexts = new Set<string>();

      // 결과 처리 및 컨텍스트 상태 업데이트
      results.forEach((res, index) => {
        const contextId = Array.from(embeddingContexts)[index];

        if (res.status === 'fulfilled') {
          const status = res.value as any;
          const normalizedStatus =
            status.status === 'pending'
              ? 'processing'
              : status.status === 'completed'
                ? 'success'
                : status.status;

          // 완료/실패된 컨텍스트 표시
          if (normalizedStatus === 'success' || normalizedStatus === 'failed') {
            completedContexts.add(contextId);
          }

          // 컨텍스트 목록에서 해당 컨텍스트의 embedding_status 업데이트
          setContexts(prev =>
            prev.map(ctx =>
              ctx.id === contextId
                ? { ...ctx, embedding_status: normalizedStatus }
                : ctx
            )
          );
        }
      });

      // 완료된 컨텍스트들은 폴링 목록에서 제거
      if (completedContexts.size > 0) {
        setEmbeddingContexts(prev => {
          const newSet = new Set(prev);
          completedContexts.forEach(id => newSet.delete(id));
          return newSet;
        });
      }
    } catch (err) {
      console.warn('임베딩 상태 폴링 실패:', err);
    }
  };

  const startEmbeddingPolling = () => {
    stopEmbeddingPolling();
    statusPollRef.current = window.setInterval(() => {
      tickEmbeddingStatusPolling();
    }, 3000);
  };

  const stopEmbeddingPolling = () => {
    if (statusPollRef.current) {
      clearInterval(statusPollRef.current);
      statusPollRef.current = null;
    }
  };

  // 임베딩 중인 컨텍스트가 있을 때만 폴링 시작/중지
  useEffect(() => {
    if (embeddingContexts.size > 0) {
      startEmbeddingPolling();
    } else {
      stopEmbeddingPolling();
    }

    return () => stopEmbeddingPolling();
  }, [embeddingContexts.size]);

  // 검색 결과와 일반 목록에 따른 차별화된 정렬 및 중복 제거 로직
  const processedContexts = useMemo(() => {
    if (!contexts.length) return [];

    const currentSearchQuery = searchParams.get('search') || '';
    // 검색을 통해 진입했는지 확인
    const isSearchResult = currentSearchQuery.trim().length > 0;

    let sortedContexts: Context[];

    if (isSearchResult) {
      // 검색 결과: 백엔드에서 받은 관련도 순서 유지 (정렬하지 않음)
      sortedContexts = [...contexts];
    } else {
      // 일반 목록: 기존대로 수정 시간 기준 정렬
      sortedContexts = [...contexts].sort((a, b) => {
        const dateA = new Date(a.updated_at).getTime();
        const dateB = new Date(b.updated_at).getTime();
        return sortOrder === 'desc' ? dateB - dateA : dateA - dateB;
      });
    }

    // 동일 제목의 컨텍스트 중 최신 버전만 유지 (검색/일반 모두 적용)
    const uniqueContexts = new Map<string, Context>();

    sortedContexts.forEach(context => {
      const existing = uniqueContexts.get(context.name);
      if (
        !existing ||
        new Date(context.updated_at) > new Date(existing.updated_at)
      ) {
        uniqueContexts.set(context.name, context);
      }
    });

    return Array.from(uniqueContexts.values());
  }, [contexts, sortOrder, searchParams]);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handleContextClick = (contextId: string) => {
    navigate(`/context/${contextId}`);
  };

  const handleEditContext = (contextId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigate(`/context/${contextId}/edit`);
  };

  const handleDeleteContext = async (
    contextId: string,
    e: React.MouseEvent
  ) => {
    e.stopPropagation();

    // 삭제 다이얼로그는 ContextActionButtons에서 처리됨
    try {
      await contextApi.deleteContext(contextId);
      toast.success('삭제 완료');
      fetchContexts(true); // 삭제 후에는 초기 로드로 처리
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : '컨텍스트 삭제에 실패했습니다.'
      );
    }
  };

  // 업데이트 스켈레톤 노출을 지연시켜 빠른 전환에서는 기존 콘텐츠를 유지
  useEffect(() => {
    // 타이머 정리 함수
    const clearTimer = () => {
      if (updateSkeletonTimer.current) {
        clearTimeout(updateSkeletonTimer.current as unknown as number);
        updateSkeletonTimer.current = null;
      }
    };

    if (isUpdating) {
      // 이전 데이터가 있으면 스켈레톤을 사용하지 않고 기존 콘텐츠를 디밍만 함
      if (hasInitialLoad && contexts.length > 0) {
        clearTimer();
        setShowUpdateSkeleton(false);
      } else {
        // 이전 데이터가 없을 때만 지연 후 스켈레톤 표시
        clearTimer();
        updateSkeletonTimer.current = window.setTimeout(() => {
          setShowUpdateSkeleton(true);
        }, 250);
      }
    } else {
      clearTimer();
      setShowUpdateSkeleton(false);
    }

    return () => {
      clearTimer();
    };
  }, [isUpdating, hasInitialLoad, contexts.length]);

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
    const words = text
      .trim()
      .split(/\s+/)
      .filter(word => word.length > 0);
    return Math.max(words.length, Math.ceil(text.length / 4)); // 대략적인 토큰 수
  };

  // 뷰 모드 변경 핸들러
  const handleViewModeChange = (mode: 'table' | 'card') => {
    setViewMode(mode);
    localStorage.setItem('context-list-view-mode', mode);
  };

  // 애니메이션 트리거를 위한 고유 키 생성 (페이지 이동 포함)
  // 데이터 변경 버전을 증가시켜 새 목록 등장 시 애니메이션을 보장
  const [listVersion, setListVersion] = useState(0);

  const animationKey = useMemo(() => {
    // 검색어는 애니메이션 키에서 제외 (검색 시에는 다른 애니메이션 처리)
    // 페이지네이션 변경시에도 애니메이션 트리거되도록 currentPage 포함
    return `${listVersion}-${selectedWorkspace?.id || 'no-ws'}-${selectedProject}-${tagFilter.join(',')}-${sortOrder}-${currentPage}`;
  }, [
    listVersion,
    selectedWorkspace?.id,
    selectedProject,
    tagFilter,
    sortOrder,
    currentPage,
  ]);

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

  // 첫 로드가 완료되지 않았고 로딩 중인 경우에만 스켈레톤 표시
  if (loading && !hasInitialLoad) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="container mx-auto px-6 py-4">
          {/* ARIA Live Region for Announcements */}
          <div
            aria-live="polite"
            aria-atomic="true"
            className="sr-only"
            id="loading-announcer"
          >
            컨텍스트를 로딩 중입니다
          </div>

          {/* Compact Header - 스켈레톤 버전 */}
          <motion.div
            className="mb-3"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
          >
            <div className="flex items-center justify-between py-2">
              {/* Title */}
              <motion.div
                className="flex items-center gap-3"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, delay: 0.1, ease: 'easeOut' }}
              >
                <BookOpen className="w-7 h-7 text-emerald-600" />
                <h1 className="text-4xl font-bold text-gray-900">Contexts</h1>
              </motion.div>

              {/* Filters - 스켈레톤 */}
              <motion.div
                className="flex items-center gap-2"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, delay: 0.2, ease: 'easeOut' }}
              >
                <HeaderFiltersSkeleton />

                {/* Add Context Button - 로딩 중에도 활성화 */}
                <ActionButton
                  onClick={() => navigate('/upload')}
                  icon={Plus}
                  iconAnimation="rotate-90"
                  hideTextOnMobile
                  aria-label="새 컨텍스트 추가"
                >
                  Add Context
                </ActionButton>
              </motion.div>
            </div>
          </motion.div>

          {/* Context List - 스켈레톤 */}
          <motion.div
            data-testid="context-list"
            className="relative"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4, ease: 'easeOut' }}
          >
            {viewMode === 'table' ? (
              <ContextTableSkeleton count={12} />
            ) : (
              <ContextCardGridSkeleton count={12} />
            )}
          </motion.div>

          {/* Pagination Skeleton */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.6, ease: 'easeOut' }}
          >
            <PaginationSkeleton />
          </motion.div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-6 py-4">
        {/* ARIA Live Region for Announcements */}
        <div
          aria-live="polite"
          aria-atomic="true"
          className="sr-only"
          id="project-selection-announcer"
        >
          {selectedProject === 'all'
            ? '모든 컨텍스트가 선택되었습니다'
            : `${projects.find(p => p.id === selectedProject)?.name || '알 수 없는'} 프로젝트가 선택되었습니다`}
        </div>

        {/* Compact Header - 첫 번째 등장 */}
        <motion.div
          className="mb-3"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
        >
          <div className="flex items-center justify-between py-2">
            {/* Title */}
            <motion.div
              className="flex items-center gap-3"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.1, ease: 'easeOut' }}
            >
              <BookOpen className="w-7 h-7 text-emerald-600" />
              <h1 className="text-4xl font-bold text-gray-900">Contexts</h1>
            </motion.div>

            {/* Filters - 두 번째 등장 */}
            <motion.div
              className="flex items-center gap-3"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.2, ease: 'easeOut' }}
            >
              {/* 검색 입력 - 프로젝트 관리 화면과 동일한 우측 배치 */}
              <form onSubmit={handleSearchSubmit} className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  ref={searchInputRef}
                  type="text"
                  placeholder="Search contexts..."
                  aria-label="Search a context"
                  value={searchQuery}
                  onChange={handleSearchInputChange}
                  onKeyDown={handleSearchKeyDown}
                  className="pl-10 pr-4 h-8 w-64 text-sm border border-gray-300 rounded-xl focus:outline-none focus:ring-0 focus:border-gray-300 transition-colors duration-150 placeholder:text-gray-400"
                />
              </form>
              {/* Project Filter */}
              <Popover
                open={isProjectFilterOpen}
                onOpenChange={setIsProjectFilterOpen}
              >
                <PopoverTrigger asChild>
                  <FilterButton
                    disabled={isUpdating}
                    active={selectedProject !== 'all'}
                    aria-label="프로젝트 필터 선택"
                  >
                    <FolderOpen className="w-4 h-4" />
                    <span>
                      {selectedProject === 'all'
                        ? 'All Projects'
                        : projects.find(p => p.id === selectedProject)?.name ||
                          'Project'}
                    </span>
                    <ChevronDown className="w-3 h-3 text-gray-400" />
                  </FilterButton>
                </PopoverTrigger>
                <PopoverContent
                  className="w-[300px] p-0 bg-white border-gray-200"
                  align="end"
                  side="bottom"
                  alignOffset={0}
                  sideOffset={4}
                >
                  <Command className="bg-white">
                    <div className="border-b border-gray-200 px-3 py-2">
                      <CommandInput
                        placeholder="Search projects..."
                        className="bg-transparent border-0 outline-none ring-0 focus:ring-0 focus:ring-offset-0 p-0 h-auto text-sm placeholder:text-gray-500"
                      />
                    </div>
                    <CommandList className="bg-white max-h-80">
                      <CommandEmpty>No projects found.</CommandEmpty>
                      <CommandGroup className="px-2 py-2">
                        {/* All Projects Option */}
                        <CommandItem
                          onSelect={() => {
                            // 프로젝트 필터 변경 시 검색 키워드 초기화 및 상태 업데이트
                            setSearchQuery('');
                            setSelectedProject('all');
                            setCurrentPage(1);
                            setIsProjectFilterOpen(false);

                            // URL 파라미터 업데이트
                            const next = new URLSearchParams(searchParams);
                            next.delete('search');
                            next.set('project', 'all');
                            next.set('page', '1');
                            setSearchParams(next);

                            // 컨텍스트 목록 즉시 새로고침
                            setContexts([]);
                            setLoading(true);
                          }}
                          className="hover:bg-gray-50"
                        >
                          <div className="flex items-center w-full">
                            <div className="flex items-center gap-3 flex-1">
                              <div className="flex items-center justify-center w-5 h-5">
                                {selectedProject === 'all' ? (
                                  <div className="w-4 h-4 bg-gray-500 rounded-full flex items-center justify-center">
                                    <Check className="w-3 h-3 text-white" />
                                  </div>
                                ) : (
                                  <div className="w-4 h-4 rounded-full border-2 border-gray-300" />
                                )}
                              </div>
                              <span className="font-medium text-sm text-gray-800">
                                All Projects
                              </span>
                            </div>
                          </div>
                        </CommandItem>

                        <Separator className="my-2 mx-2" />

                        {/* Individual Projects */}
                        {projects.map(project => {
                          const isSelected = selectedProject === project.id;
                          const projectColor = getProjectColor(project.id);
                          return (
                            <CommandItem
                              key={project.id}
                              onSelect={() => {
                                // 프로젝트 필터 변경 시 검색 키워드 초기화 및 상태 업데이트
                                setSearchQuery('');
                                setSelectedProject(project.id);
                                setCurrentPage(1);
                                setIsProjectFilterOpen(false);

                                // URL 파라미터 업데이트
                                const next = new URLSearchParams(searchParams);
                                next.delete('search');
                                next.set('project', project.id);
                                next.set('page', '1');
                                setSearchParams(next);

                                // 컨텍스트 목록 즉시 새로고침
                                setContexts([]);
                                setLoading(true);
                              }}
                              className="hover:bg-gray-50"
                            >
                              <div className="flex items-center w-full">
                                <div className="flex items-center gap-3 flex-1 min-w-0">
                                  <div className="flex items-center justify-center w-5 h-5">
                                    {isSelected ? (
                                      <div
                                        className="w-4 h-4 rounded-full flex items-center justify-center"
                                        style={{
                                          backgroundColor: projectColor,
                                        }}
                                      >
                                        <Check className="w-3 h-3 text-white" />
                                      </div>
                                    ) : (
                                      <div
                                        className="w-4 h-4 rounded-full border-2"
                                        style={{ borderColor: projectColor }}
                                      />
                                    )}
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="font-medium text-sm truncate text-gray-800">
                                      {project.name}
                                    </div>
                                    {project.description && (
                                      <div className="text-xs text-gray-500 truncate">
                                        {project.description}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </CommandItem>
                          );
                        })}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>

              {/* Tags Filter */}
              <Popover>
                <PopoverTrigger asChild>
                  <FilterButton
                    disabled={isUpdating}
                    active={tagFilter.length > 0}
                    aria-label="태그 필터 선택"
                  >
                    <Tag className="w-4 h-4" />
                    <span>
                      {tagFilter.length === 0
                        ? 'Tags'
                        : `${tagFilter.length} selected`}
                    </span>
                    <ChevronDown className="w-3 h-3 text-gray-400" />
                  </FilterButton>
                </PopoverTrigger>
                <PopoverContent
                  className="w-[300px] p-0 bg-white border-gray-200"
                  align="end"
                  side="bottom"
                  alignOffset={0}
                  sideOffset={4}
                >
                  <Command className="bg-white">
                    <div className="border-b border-gray-200 px-3 py-2">
                      <CommandInput
                        placeholder="Search tags..."
                        className="bg-transparent border-0 outline-none ring-0 focus:ring-0 focus:ring-offset-0 p-0 h-auto text-sm placeholder:text-gray-500"
                      />
                    </div>
                    <CommandList className="bg-white max-h-80">
                      <CommandEmpty>No tags found.</CommandEmpty>
                      <CommandGroup className="px-2 py-2">
                        {/* All Tags Option */}
                        <CommandItem
                          onSelect={() => {
                            setTagFilter([]);
                            setCurrentPage(1);
                          }}
                          className="hover:bg-gray-50"
                        >
                          <div className="flex items-center w-full">
                            <div className="flex items-center gap-3 flex-1">
                              <div className="flex items-center justify-center w-5 h-5">
                                {tagFilter.length === 0 ? (
                                  <div className="w-4 h-4 bg-gray-500 rounded-full flex items-center justify-center">
                                    <Check className="w-3 h-3 text-white" />
                                  </div>
                                ) : (
                                  <div className="w-4 h-4 rounded-full border-2 border-gray-300" />
                                )}
                              </div>
                              <span className="font-medium text-sm text-gray-800">
                                Show All
                              </span>
                            </div>
                          </div>
                        </CommandItem>

                        <Separator className="my-2 mx-2" />

                        {/* Individual Tags */}
                        {availableTags.map(tag => (
                          <CommandItem
                            key={tag}
                            onSelect={() => {
                              const newTagFilter = tagFilter.includes(tag)
                                ? tagFilter.filter(t => t !== tag)
                                : [...tagFilter, tag];
                              setTagFilter(newTagFilter);
                              setCurrentPage(1);
                            }}
                            className="hover:bg-gray-50"
                          >
                            <div className="flex items-center w-full">
                              <div className="flex items-center gap-3 flex-1">
                                <div className="flex items-center justify-center w-5 h-5">
                                  {tagFilter.includes(tag) ? (
                                    <div className="w-4 h-4 bg-purple-500 rounded-full flex items-center justify-center">
                                      <Check className="w-3 h-3 text-white" />
                                    </div>
                                  ) : (
                                    <div className="w-4 h-4 rounded-full border-2 border-gray-300" />
                                  )}
                                </div>
                                <span className="font-medium text-sm text-gray-800">
                                  {tag}
                                </span>
                              </div>
                            </div>
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>

              {/* Sort Filter */}
              {urlSearchQuery.trim() ? (
                <FilterButton disabled aria-label="검색 시 관련도순 정렬">
                  <Filter className="w-4 h-4" />
                  <span>Relevance</span>
                </FilterButton>
              ) : (
                <FilterButton
                  variant="toggle"
                  disabled={isUpdating}
                  onClick={() =>
                    setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc')
                  }
                  aria-label={`정렬 순서: ${sortOrder === 'desc' ? '최신순' : '오래된순'}`}
                >
                  {sortOrder === 'desc' ? (
                    <SortDesc className="w-4 h-4" />
                  ) : (
                    <SortAsc className="w-4 h-4" />
                  )}
                  <span>{sortOrder === 'desc' ? 'Newest' : 'Oldest'}</span>
                </FilterButton>
              )}

              {/* View Mode Toggle */}
              <div className="flex items-center bg-gray-100 rounded-lg p-1">
                <Button
                  size="sm"
                  variant={viewMode === 'card' ? 'default' : 'ghost'}
                  disabled={isUpdating}
                  onClick={() => handleViewModeChange('card')}
                  className={`h-6 px-2 text-xs transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed ${
                    viewMode === 'card'
                      ? 'bg-white text-gray-900 shadow-sm'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-white/50'
                  }`}
                >
                  <Grid3X3 className="w-3 h-3" />
                </Button>
                <Button
                  size="sm"
                  variant={viewMode === 'table' ? 'default' : 'ghost'}
                  disabled={isUpdating}
                  onClick={() => handleViewModeChange('table')}
                  className={`h-6 px-2 text-xs transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed ${
                    viewMode === 'table'
                      ? 'bg-white text-gray-900 shadow-sm'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-white/50'
                  }`}
                >
                  <List className="w-3 h-3" />
                </Button>
              </div>

              {/* Add Context Button - Context Hub 시그니처 스타일 */}
              <ActionButton
                onClick={() => {
                  // 선택된 프로젝트가 'all'이 아닐 때만 URL 파라미터로 전달
                  const targetUrl =
                    selectedProject !== 'all'
                      ? `/upload?project=${encodeURIComponent(selectedProject)}`
                      : '/upload';
                  navigate(targetUrl);
                }}
                disabled={isUpdating}
                icon={Plus}
                iconAnimation="rotate-90"
                hideTextOnMobile
                aria-label="새 컨텍스트 추가"
              >
                Add Context
              </ActionButton>
            </motion.div>
          </div>
        </motion.div>

        {/* Error Display */}
        {error && (
          <motion.div
            className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
          >
            <p className="text-red-600">{error}</p>
          </motion.div>
        )}

        {/* Context List - Table or Card View - 세 번째 등장 */}
        <motion.div
          data-testid="context-list"
          className="relative"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4, ease: 'easeOut' }}
        >
          {/* 업데이트 중일 때는 오버레이 제거하고 애니메이션만 사용 */}

          {/* processedContexts 기반 렌더링 */}
          {showUpdateSkeleton ? (
            viewMode === 'table' ? (
              <ContextTableSkeleton count={12} />
            ) : (
              <ContextCardGridSkeleton count={12} />
            )
          ) : processedContexts.length === 0 ? (
            isUpdating ? (
              // 빠른 갱신 동안 빈 상태 깜빡임을 막기 위한 자리차지 요소
              <div aria-hidden className="h-24" />
            ) : (
              <div data-testid="empty-state">
                {urlSearchQuery.trim() ? (
                  <NoSearchResults searchQuery={urlSearchQuery} />
                ) : selectedProject !== 'all' ? (
                  <EmptyProjectContexts
                    projectName={
                      projects.find(p => p.id === selectedProject)?.name ||
                      '선택된 프로젝트'
                    }
                    onCreateContext={() => navigate('/upload')}
                  />
                ) : tagFilter.length > 0 ? (
                  <EmptyFilteredContexts
                    hasActiveFilters={true}
                    onClearFilters={() => {
                      setTagFilter([]);
                      setCurrentPage(1);
                    }}
                  />
                ) : (
                  <EmptyContexts onCreateContext={() => navigate('/upload')} />
                )}
              </div>
            )
          ) : viewMode === 'table' ? (
            /* Table View - 테이블 내용 자체는 순차 등장 */
            <AnimatePresence mode="wait">
              <motion.div
                key={animationKey}
                className={`bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden transition-opacity duration-300 ${isUpdating ? 'opacity-50' : 'opacity-100'}`}
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4, delay: 0.1, ease: 'easeOut' }}
              >
                {/* Table Header */}
                <div className="grid grid-cols-11 gap-4 px-6 py-4 border-b border-gray-200 bg-gray-50/60">
                  <div className="col-span-3">
                    <div className="flex items-center gap-2">
                      <Brain className="w-4 h-4 text-gray-400" />
                      <span className="text-sm font-medium text-gray-700">
                        Name
                      </span>
                    </div>
                  </div>
                  <div className="col-span-2 hidden md:flex">
                    <div className="flex items-center gap-2">
                      <FolderOpen className="w-4 h-4 text-gray-400" />
                      <span className="text-sm font-medium text-gray-700">
                        Project
                      </span>
                    </div>
                  </div>
                  <div className="col-span-2 hidden sm:flex">
                    <div className="flex items-center gap-2">
                      <Hash className="w-4 h-4 text-gray-400" />
                      <span className="text-sm font-medium text-gray-700">
                        Size
                      </span>
                    </div>
                  </div>
                  <div className="col-span-2 hidden lg:flex">
                    <span className="text-sm font-medium text-gray-700">
                      Tags
                    </span>
                  </div>
                  <div className="col-span-2 lg:col-span-2">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-gray-400" />
                      <span className="text-sm font-medium text-gray-700">
                        Updated
                      </span>
                    </div>
                  </div>
                </div>

                {/* Table Body */}
                {processedContexts.map(context => {
                  const tags = context.metadata?.tags || [];

                  return (
                    <div
                      key={context.id}
                      data-context-id={context.id}
                      data-testid="context-item"
                      className={`grid grid-cols-11 gap-4 px-6 py-4 hover:bg-gray-50/80 transition-all duration-150 cursor-pointer border-b border-gray-100 last:border-b-0 group ${
                        processedContexts.indexOf(context) % 2 === 0
                          ? 'bg-white'
                          : 'bg-gray-50/20'
                      }`}
                      onClick={() => handleContextClick(context.id)}
                    >
                      <div className="col-span-3 flex items-center gap-3">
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
                          return (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
                              {projectName}
                            </span>
                          );
                        })()}
                      </div>
                      <div className="col-span-2 hidden sm:flex items-center">
                        <span
                          className="text-sm text-gray-600 font-mono"
                          data-testid="token-count"
                        >
                          {getContextSize(context)} tokens
                        </span>
                      </div>
                      <div className="col-span-2 hidden lg:flex items-center">
                        <div className="flex flex-wrap gap-1">
                          {tags.slice(0, 2).map((tag: string) => (
                            <span
                              key={tag}
                              className="text-xs bg-purple-50 text-purple-700 px-2 py-1 rounded-full font-medium"
                            >
                              {tag}
                            </span>
                          ))}
                          {tags.length > 2 && (
                            <span className="text-xs bg-purple-50 text-purple-700 px-2 py-1 rounded-full font-medium">
                              +{tags.length - 2}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="col-span-2 lg:col-span-2 flex items-center justify-between">
                        <div className="flex flex-col">
                          <span className="text-sm text-gray-600">
                            {formatDate(context.updated_at)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <ContextActionButtons
                            contextId={context.id}
                            contextName={context.name}
                            onEdit={handleEditContext}
                            onDelete={handleDeleteContext}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </motion.div>
            </AnimatePresence>
          ) : (
            /* Card View with Simple Dynamic Sort Grid Animation */
            <AnimatePresence mode="wait">
              <motion.div
                key={animationKey}
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
                initial="hidden"
                animate="visible"
                exit="exit"
                variants={{
                  hidden: { opacity: 0, y: 20 },
                  visible: {
                    opacity: 1,
                    y: 0,
                    transition: {
                      duration: ANIMATION_CONFIG.duration,
                      delay: 0.1,
                      staggerChildren: ANIMATION_CONFIG.staggerDelay,
                      delayChildren: ANIMATION_CONFIG.containerDelay + 0.1,
                    },
                  },
                  exit: {
                    opacity: 0,
                    y: -10,
                    transition: {
                      duration: ANIMATION_CONFIG.duration * 0.5,
                      staggerChildren: ANIMATION_CONFIG.staggerDelay,
                      staggerDirection: -1,
                    },
                  },
                }}
              >
                {processedContexts.map(context => {
                  const tags = context.metadata?.tags || [];

                  return (
                    <motion.div
                      key={context.id}
                      data-context-id={context.id}
                      data-testid="context-item"
                      initial="hidden"
                      animate="visible"
                      exit="exit"
                      whileHover="hover"
                      variants={{
                        hidden: {
                          opacity: 0,
                        },
                        visible: {
                          opacity: 1,
                          transition: {
                            duration: ANIMATION_CONFIG.duration,
                            ease: [0.23, 1, 0.32, 1],
                          },
                        },
                        exit: {
                          opacity: 0,
                          transition: {
                            duration: ANIMATION_CONFIG.duration * 0.5,
                            ease: 'easeIn',
                          },
                        },
                        hover: {
                          scale: 1.02,
                          y: -4,
                          transition: {
                            duration: ANIMATION_CONFIG.hoverDuration,
                            ease: 'easeOut',
                          },
                        },
                      }}
                      className="group relative bg-gradient-to-br from-white to-gray-50/50 border-2 border-gray-200/60 rounded-2xl p-6 shadow-[0_8px_30px_rgba(0,0,0,0.04)] hover:shadow-[0_12px_40px_rgba(0,0,0,0.08)] backdrop-blur-sm cursor-pointer transition-all duration-300 hover:border-emerald-600 [&:has(.edit-btn:hover)]:border-emerald-700"
                      onClick={() => handleContextClick(context.id)}
                    >
                      {/* Inner glow effect */}
                      <div className="absolute -inset-1 bg-gradient-to-r from-primary-600 to-primary-700 rounded-2xl opacity-5" />

                      <div className="relative flex flex-col h-full">
                        {/* Header */}
                        <div className="flex items-start gap-3 mb-3">
                          <div className="flex-shrink-0">
                            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-600 to-emerald-700 flex items-center justify-center shadow-md group-hover:shadow-lg group-hover:scale-110 group-hover:rotate-6 transition-all duration-400">
                              <Brain className="w-6 h-6 text-white" />
                            </div>
                          </div>
                          <div className="flex-1 min-w-0">
                            <h3 className="font-semibold text-gray-900 group-hover:text-emerald-700 transition-colors duration-300 line-clamp-2 mb-1">
                              {context.name}
                            </h3>
                            {context.description && (
                              <p className="text-sm text-gray-500 group-hover:text-gray-600 transition-colors duration-300 line-clamp-2">
                                {context.description}
                              </p>
                            )}
                          </div>

                          {/* Action Buttons - positioned to overlap bottom border with subtle slide-up effect */}
                          <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 translate-y-6 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transform transition-all duration-250 ease-out z-20">
                            <div className="bg-white/95 backdrop-blur-sm rounded-xl shadow-lg border border-gray-200/50 p-1.5">
                              <ContextActionButtons
                                contextId={context.id}
                                contextName={context.name}
                                onEdit={handleEditContext}
                                onDelete={handleDeleteContext}
                                className="gap-1.5"
                              />
                            </div>
                          </div>
                        </div>

                        {/* Metadata - flexible space */}
                        <div className="flex-1 space-y-2">
                          {/* Type and Size */}
                          <div className="flex items-center gap-4 text-sm">
                            <div className="flex items-center gap-2">
                              <FolderOpen className="w-4 h-4 text-gray-400" />
                              {(() => {
                                const projectName = getContextProjectName(
                                  context.id
                                );
                                return (
                                  <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
                                    {projectName}
                                  </span>
                                );
                              })()}
                            </div>
                            <div className="flex items-center gap-2">
                              <Hash className="w-4 h-4 text-gray-400" />
                              <span
                                className="text-gray-600 font-mono text-xs"
                                data-testid="token-count"
                              >
                                {getContextSize(context)} tokens
                              </span>
                            </div>
                          </div>

                          {/* Tags */}
                          {tags.length > 0 && (
                            <div className="flex flex-wrap gap-1 justify-end">
                              {tags.slice(0, 3).map((tag: string) => (
                                <span
                                  key={tag}
                                  className="text-xs bg-purple-50 text-purple-700 px-2 py-1 rounded-full font-medium"
                                >
                                  {tag}
                                </span>
                              ))}
                              {tags.length > 3 && (
                                <span className="text-xs bg-purple-50 text-purple-700 px-2 py-1 rounded-full font-medium">
                                  +{tags.length - 3}
                                </span>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Footer - always at bottom */}
                        <div className="flex items-center justify-between pt-3 mt-2 border-t border-gray-100">
                          <div className="flex items-center gap-2 text-xs text-gray-500">
                            <Calendar className="w-3 h-3" />
                            <span>
                              Updated {formatDate(context.updated_at)}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-xs px-2 py-1 rounded-full font-medium ${
                                !context.is_active
                                  ? 'bg-orange-50 text-orange-700'
                                  : context.embedding_status === 'failed'
                                    ? 'bg-red-50 text-red-700'
                                    : context.embedding_status === 'processing'
                                      ? 'bg-blue-50 text-blue-700'
                                      : 'bg-emerald-50 text-emerald-700'
                              }`}
                              title={
                                context.embedding_status === 'failed'
                                  ? context.embedding_error || undefined
                                  : undefined
                              }
                            >
                              {!context.is_active
                                ? 'Inactive'
                                : context.embedding_status === 'failed'
                                  ? 'failed'
                                  : context.embedding_status === 'processing'
                                    ? 'processing'
                                    : 'successed'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </motion.div>
            </AnimatePresence>
          )}
        </motion.div>

        {/* Enhanced Pagination - 네 번째 등장 */}
        {totalContexts > 0 && (
          <motion.div
            className="flex items-center justify-between mt-4"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.6, ease: 'easeOut' }}
          >
            {/* Enhanced Page Info */}
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center">
                <svg
                  className="w-4 h-4 text-gray-600"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zM3 10a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H4a1 1 0 01-1-1v-6zM14 9a1 1 0 00-1 1v6a1 1 0 001 1h2a1 1 0 001-1v-6a1 1 0 00-1-1h-2z"
                  />
                </svg>
              </div>
              <div>
                <div className="text-sm font-medium text-gray-900">
                  {totalContexts === 1
                    ? urlSearchQuery.trim()
                      ? '1 context found'
                      : '1 context'
                    : urlSearchQuery.trim()
                      ? `${totalContexts} contexts found`
                      : `${totalContexts} contexts`}
                </div>
                {urlSearchQuery.trim() && (
                  <div className="text-xs text-gray-500 mt-0.5">
                    Search results
                  </div>
                )}
              </div>
            </div>

            {/* Modern Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="h-9 px-3 border-gray-200 hover:border-gray-300 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 rounded-lg"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span className="hidden sm:inline ml-1">Previous</span>
                </Button>

                {/* Page Indicator */}
                <div className="flex items-center gap-2 px-3 py-1.5 bg-gray-50 rounded-lg border border-gray-200 shadow-sm">
                  <span className="text-sm font-medium text-gray-900">
                    {currentPage}
                  </span>
                  <span className="text-xs text-gray-400">of</span>
                  <span className="text-sm text-gray-600">{totalPages}</span>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  className="h-9 px-3 border-gray-200 hover:border-gray-300 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 rounded-lg"
                >
                  <span className="hidden sm:inline mr-1">Next</span>
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            )}
          </motion.div>
        )}

        {/* 중복된 EmptyState 제거 - 이제 테이블 내부에서 처리 */}
      </div>
    </div>
  );
}
