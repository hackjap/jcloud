import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  Network,
  RefreshCw,
  Settings,
  Maximize2,
  Upload,
  FileText,
  Code,
  Database,
  AlertTriangle,
  RotateCcw,
  BookOpen,
  GitBranch,
  FolderOpen,
  ChevronDown,
} from 'lucide-react';
// Card and Alert components removed - using custom div layout instead
import { Button } from '@/components/ui/button';
import { FilterButton } from '@/components/ui/filter-button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { Separator } from '@/components/ui/separator';
import { Check } from 'lucide-react';
import ReactFlow, {
  Node,
  Edge,
  addEdge,
  Connection,
  useNodesState,
  useEdgesState,
  Controls,
  MiniMap,
  Background,
  BackgroundVariant,
  NodeProps,
  Handle,
  Position,
  useReactFlow,
  ReactFlowProvider,
  ConnectionLineType,
  MarkerType,
} from 'reactflow';
import { useNavigate } from 'react-router-dom';

import 'reactflow/dist/style.css';
import { Context } from '../lib/api';
import {
  transformContextsToFlowData,
  FlowTransformResult,
} from '../utils/transformContextToFlow';
import {
  createLayoutEngine,
  DEFAULT_LAYOUT_CONFIG,
} from '../utils/layoutEngine';
import { ContextDetailModal } from '../components/ContextDetailModal';
import { CustomNode, CenterCustomNode } from '../components/CustomNode';
import { CustomEdge, EdgeMarkerDefinitions } from '../components/CustomEdge';
import AnimatedEdge from '../components/AnimatedEdge';
import TrafficEdge from '../components/TrafficEdge';
import { ProjectNode } from '../components/ProjectNode';
// ProjectFilter import removed - not used in this page
import { SearchBox } from '../components/SearchBox';
import { useProjectState } from '../lib/projectContext';
import { filterBySelectedProjects } from '../utils/projectUtils';
import { useGraphSearch } from '../hooks/useGraphSearch';
import { useWorkspaceState } from '../lib/workspaceContext';
import { setServiceMode } from '../services';

// 프로젝트별 고유 색상 생성 함수 (Context Hub 스타일 - 모던한 그라데이션 색상)
const getProjectColor = (projectId: string): string => {
  // 미리 정의된 Context Hub 브랜드 색상 팔레트 (그라데이션에 적합한 색상들)
  const modernColors = [
    '#059669', // emerald-600 (메인 브랜드)
    '#7c3aed', // violet-600
    '#dc2626', // red-600
    '#ea580c', // orange-600
    '#0891b2', // cyan-600
    '#9333ea', // purple-600
    '#c2410c', // orange-700
    '#0f766e', // teal-700
    '#1e40af', // blue-700
    '#be123c', // rose-700
    '#a21caf', // fuchsia-700
    '#4338ca', // indigo-700
  ];

  // 해시 계산으로 일관성 있는 색상 선택
  let hash = 0;
  for (let i = 0; i < projectId.length; i++) {
    hash = projectId.charCodeAt(i) + ((hash << 5) - hash);
  }

  // 'none' 프로젝트는 특별한 회색 계열
  if (projectId === 'none') {
    return '#64748b'; // slate-500
  }

  // 해시값으로 색상 선택
  const colorIndex = Math.abs(hash) % modernColors.length;
  return modernColors[colorIndex];
};

// 컨텍스트 타입별 아이콘 매핑
const getContextIcon = (contextType: string) => {
  const iconMap = {
    document: FileText,
    api: Code,
    guide: BookOpen,
    schema: Database,
    default: FileText,
  };

  return iconMap[contextType as keyof typeof iconMap] || iconMap.default;
};

// Obsidian 스타일 커스텀 노드 컴포넌트
const ObsidianNode: React.FC<NodeProps<any>> = ({ data, selected }) => {
  const Icon = getContextIcon(data.contextType || 'default');

  return (
    <div className="relative">
      <div
        className={`
          obsidian-node transition-all duration-200 
          ${selected ? 'scale-110 ring-2 ring-blue-400 ring-opacity-50' : 'hover:scale-105'}
          ${
            data.isCenter
              ? 'px-6 py-4 rounded-xl border bg-blue-500 border-blue-600 text-white'
              : 'w-12 h-12 rounded-full border bg-slate-800 border-slate-600 text-slate-100 flex items-center justify-center'
          }
          shadow-lg backdrop-blur-sm
        `}
        style={{
          minWidth: data.isCenter ? '140px' : 'auto',
          boxShadow: selected
            ? '0 8px 25px rgba(59, 130, 246, 0.3), 0 0 0 1px rgba(147, 197, 253, 0.2)'
            : data.isCenter
              ? '0 8px 20px rgba(59, 130, 246, 0.4), 0 0 0 1px rgba(147, 197, 253, 0.3)'
              : '0 2px 8px rgba(0, 0, 0, 0.2), 0 0 0 1px rgba(148, 163, 184, 0.1)',
        }}
      >
        {/* Handle 위치를 노드 중심으로 조정 */}
        <Handle
          type="target"
          position={Position.Top}
          className="opacity-0"
          style={{
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            border: 'none',
            background: 'transparent',
          }}
        />
        <Handle
          type="source"
          position={Position.Bottom}
          className="opacity-0"
          style={{
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            border: 'none',
            background: 'transparent',
          }}
        />

        {data.isCenter ? (
          // 중앙 노드 레이아웃 (강조 색상)
          <div className="flex flex-col items-center space-y-2">
            <span className="font-medium text-center text-lg">
              {data.label}
            </span>
          </div>
        ) : (
          // 일반 노드 레이아웃 (아이콘만)
          <div className="flex flex-col items-center justify-center">
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>

      {/* 일반 노드의 제목 표시 (노드 아래쪽에) */}
      {!data.isCenter && (
        <div className="absolute top-full left-1/2 transform -translate-x-1/2 mt-2 z-10">
          <div className="bg-white dark:bg-slate-800 px-3 py-2 rounded-md shadow-sm border border-slate-200 dark:border-slate-600 min-w-[200px] max-w-[280px]">
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300 block truncate">
              {data.label}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

// 엣지 타입 정의 (새로운 커스텀 엣지 사용)
const edgeTypes = {
  customEdge: CustomEdge,
  animatedEdge: AnimatedEdge, // 애니메이션 에지
  trafficEdge: TrafficEdge, // 패킷 이동 애니메이션
};

// 빈 초기 노드/엣지 (API에서 데이터를 가져올 때까지)
const initialNodes: Node[] = [];
const initialEdges: Edge[] = [];

// 메인 컴포넌트를 ReactFlowProvider로 래핑하기 위한 내부 컴포넌트
function GraphViewPageContent() {
  const navigate = useNavigate();
  const { fitView, setCenter, getZoom } = useReactFlow();
  const { selectedWorkspace } = useWorkspaceState();
  const {
    projects,
    contexts: providerContexts,
    groupedContexts,
    selectedProjectIds,
    setSelectedProjectIds,
    isLoading: projectsLoading,
    error: projectsError,
    loadProjectData,
  } = useProjectState();

  // 검색 기능 훅 추가
  const { getSearchableNodes } = useGraphSearch();

  const [currentZoom, setCurrentZoom] = useState(1);
  const [flowData, setFlowData] = useState<FlowTransformResult | null>(null);
  const [selectedContext, setSelectedContext] = useState<Context | null>(null);
  const [searchFocusedNodeId, setSearchFocusedNodeId] = useState<string | null>(
    null
  );
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  // API-only mode
  const [isInitialRender, setIsInitialRender] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  // Project filter dropdown state
  const [isProjectFilterOpen, setIsProjectFilterOpen] = useState(false);
  // removed unused local graphData state
  const edgeAnimationTimeoutsRef = useRef<number[]>([]);
  const addedEdgeIdsRef = useRef<Set<string>>(new Set());
  const isAnimatingEdgesRef = useRef<boolean>(false);
  const graphContainerRef = useRef<HTMLDivElement | null>(null);

  // 노드 타입 정의
  const nodeTypes = React.useMemo(
    () => ({
      obsidianNode: ObsidianNode, // 기존 호환성
      customNode: CustomNode,
      centerNode: CenterCustomNode,
      projectNode: ProjectNode, // 프로젝트 허브 노드
    }),
    []
  );

  // ReactFlow 상태 관리
  const [nodes, setNodes, onNodesChangeOriginal] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  // Build adjacency map once per edge change for fast connectivity checks
  const adjacencyMap = React.useMemo(() => {
    const map = new Map<string, Set<string>>();
    edges.forEach(edge => {
      if (!map.has(edge.source)) map.set(edge.source, new Set<string>());
      if (!map.has(edge.target)) map.set(edge.target, new Set<string>());
      map.get(edge.source)!.add(edge.target);
      map.get(edge.target)!.add(edge.source);
    });
    return map;
  }, [edges]);

  // 향상된 검색 노드 포커싱 함수 (nodes 초기화 후)
  const handleSearchNodeSelect = useCallback(
    (nodeId: string) => {
      setSearchFocusedNodeId(nodeId);
      setSelectedNodeId(nodeId);

      // 검색된 노드로 포커스 이동
      const targetNode = nodes.find(node => node.id === nodeId);
      if (targetNode) {
        setCenter(targetNode.position.x, targetNode.position.y, {
          zoom: 1.2,
          duration: 800,
        });
      }
    },
    [nodes, setCenter]
  );

  // 프로젝트 노드 드래그를 위한 상태
  const projectPositionsRef = useRef<Map<string, { x: number; y: number }>>(
    new Map()
  );

  // 드래그 애니메이션을 위한 상태
  const [isDragging, setIsDragging] = useState(false);

  // 부드러운 보간 함수 (easeOutCubic)
  const easeOutCubic = (t: number): number => {
    return 1 - Math.pow(1 - t, 3);
  };

  // 프로젝트 노드의 초기 위치를 저장
  useEffect(() => {
    nodes.forEach(node => {
      if (node.id.startsWith('project-')) {
        projectPositionsRef.current.set(node.id, {
          x: node.position.x,
          y: node.position.y,
        });
      }
    });
  }, [nodes]);

  // 프로젝트 접기/펼치기 상태 관리
  const [collapsedProjects, setCollapsedProjects] = useState<Set<string>>(
    new Set()
  );

  // 프로젝트 접기/펼치기 토글 함수
  const handleToggleProjectCollapse = useCallback((projectId: string) => {
    setCollapsedProjects(prev => {
      const newSet = new Set(prev);
      if (newSet.has(projectId)) {
        newSet.delete(projectId);
      } else {
        newSet.add(projectId);
      }
      return newSet;
    });
  }, []);

  // 프로젝트 노드를 드래그할 때 연결된 컨텍스트 노드들도 함께 움직이도록 하는 커스텀 핸들러
  const onNodesChange = useCallback(
    (changes: any[]) => {
      // 프로젝트 노드의 드래그를 감지하고 컨텍스트 노드들을 동기화
      const projectDragChanges = changes.filter(
        change =>
          change.type === 'position' &&
          change.id?.startsWith('project-') &&
          change.position &&
          change.dragging
      );

      // 드래그 상태 추적 (성능 최적화)
      const dragChanges = changes.filter(
        change => change.type === 'position' && change.dragging !== undefined
      );

      // 드래그 시작/종료 상태 추적
      const isDragStart = dragChanges.some(
        change => change.dragging && !isDragging
      );

      const isDragEnd = dragChanges.some(
        change => !change.dragging && isDragging
      );

      if (isDragStart) {
        setIsDragging(true);
      } else if (isDragEnd) {
        setIsDragging(false);
      }

      // 추가할 컨텍스트 노드 변경사항들
      const contextMoveChanges: any[] = [];

      if (projectDragChanges.length > 0) {
        projectDragChanges.forEach(change => {
          const projectId = change.id;
          const newPosition = change.position;
          const prevPosition = projectPositionsRef.current.get(projectId);

          if (prevPosition) {
            const deltaX = newPosition.x - prevPosition.x;
            const deltaY = newPosition.y - prevPosition.y;

            if (Math.abs(deltaX) > 0.1 || Math.abs(deltaY) > 0.1) {
              // 연결된 컨텍스트 노드들을 찾아서 동일한 변경사항 생성
              const connectedEdges = edges.filter(
                edge => edge.source === projectId
              );

              // 컨텍스트 노드들을 거리순으로 정렬하여 계층적 애니메이션 효과
              const nodesWithDistance = connectedEdges
                .map(edge => {
                  const contextNode = nodes.find(
                    node => node.id === edge.target
                  );
                  if (!contextNode) return null;

                  const dxp = contextNode.position.x - newPosition.x;
                  const dyp = contextNode.position.y - newPosition.y;
                  const distance = Math.hypot(dxp, dyp);

                  return {
                    edge,
                    node: contextNode,
                    distance,
                  };
                })
                .filter(Boolean);

              // 거리순으로 정렬 (가까운 것부터)
              nodesWithDistance.sort((a, b) => a!.distance - b!.distance);

              nodesWithDistance.forEach((item, index) => {
                if (!item) return;

                const { edge, node: contextNode, distance } = item;
                const FLOW_MAX_RADIUS = 220; // transformContextToFlow.ts의 배치 반경과 일치

                let factor = 1;
                if (change.dragging) {
                  // 거리 기반 factor 계산 (더 부드러운 곡선)
                  const normalizedDistance = Math.min(
                    distance / FLOW_MAX_RADIUS,
                    1
                  );

                  // easeOutCubic을 사용하여 더 자연스러운 움직임
                  const easedDistance = easeOutCubic(normalizedDistance);

                  // 연결선이 떨어지지 않도록 거의 완벽하게 동기화
                  const baseFactor = 0.98 + easedDistance * 0.01; // 0.98 ~ 0.99 (거의 완벽 동기화)

                  // 순서 기반 지연을 완전히 제거
                  const delayFactor = Math.max(1 - index * 0.005, 0.98); // 최소 0.98 보장

                  factor = baseFactor * delayFactor;

                  // 최소값을 거의 1에 가깝게 설정하여 완전 동기화
                  factor = Math.max(factor, 0.95);
                } else {
                  // 드래그 종료 시 탄성 효과로 제자리로 스냅
                  factor = 1;
                }

                const newContextPosition = {
                  x: contextNode.position.x + deltaX * factor,
                  y: contextNode.position.y + deltaY * factor,
                };

                // 컨텍스트 노드도 동일한 형태의 position change 추가
                contextMoveChanges.push({
                  id: edge.target,
                  type: 'position',
                  position: newContextPosition,
                  positionAbsolute: newContextPosition,
                  dragging: change.dragging, // 프로젝트와 동일한 dragging 상태 유지
                });
              });
            }
          }

          // 현재 위치를 저장
          projectPositionsRef.current.set(projectId, newPosition);
        });
      }

      // 원본 변경사항과 컨텍스트 노드 변경사항을 합쳐서 한 번에 적용
      const allChanges = [...changes, ...contextMoveChanges];

      if (contextMoveChanges.length > 0) {
        // batched apply of project + context changes
      }

      // 모든 변경사항을 한 번에 적용 (애니메이션 유지)
      onNodesChangeOriginal(allChanges);

      // 깜빡임 방지를 위해 드래그 시 에지 업데이트 제거
      // CSS와 className 변경으로만 처리
    },
    [onNodesChangeOriginal, edges, nodes, isDragging, easeOutCubic]
  );

  const onConnect = useCallback(
    (params: Connection) => setEdges((eds: Edge[]) => addEdge(params, eds)),
    [setEdges]
  );

  // 에지 변경 핸들러 - 드래그 중일 때 즉시 반응하도록 수정
  const onEdgesChangeHandler = useCallback(
    (changes: any[]) => {
      // 드래그 중일 때는 즉시 적용, 아닐 때는 기본 핸들러 사용
      if (isDragging) {
        // 드래그 중에는 모든 에지 변경을 즉시 적용
        onEdgesChange(changes);
      } else {
        onEdgesChange(changes);
      }
    },
    [onEdgesChange, isDragging]
  );

  // 깜빡임 방지를 위해 불필요한 에지 업데이트 제거
  // 드래그 중에는 CSS와 memoized visibleEdges로만 처리

  // 노드 호버 이벤트 핸들러
  const onNodeMouseEnter = useCallback(
    (_event: React.MouseEvent, node: Node) => {
      setHoveredNodeId(node.id);
    },
    []
  );

  const onNodeMouseLeave = useCallback(() => {
    setHoveredNodeId(null);
  }, []);

  // 노드 클릭 이벤트 핸들러 (하이라이트 기능 추가)
  const onNodeClick = useCallback(
    (_event: React.MouseEvent, node: Node) => {
      // 선택된 노드 ID 업데이트
      setSelectedNodeId(prev => (prev === node.id ? null : node.id));

      // 프로젝트 노드 클릭은 무시 (ProjectNode에서 자체 처리)
      if (node.id.startsWith('project-')) {
        return;
      }

      // 컨텍스트 노드 클릭 시 모달 오픈 (사이드 패널과 동일한 동작)
      if (node.data?.context) {
        // 노드에 전체 컨텍스트가 포함된 경우 그대로 사용하되, 날짜 정보가 없으면 기본값 제공

        // contextItem에서 실제 날짜 정보를 찾아서 사용
        const currentContexts = Object.values(groupedContexts).flatMap(
          group => group.contexts
        );
        const contextItem = currentContexts.find(ctx => ctx.id === node.id);

        const contextWithDates = {
          ...node.data.context,
          name:
            contextItem?.title ||
            node.data.context.name ||
            `Context ${node.id.slice(0, 8)}`, // 컨텍스트명 추가
          description: node.data.context.description || '', // API에서 description 가져오기
          created_at:
            contextItem?.createdAt ||
            node.data.context.created_at ||
            new Date().toISOString(),
          updated_at:
            contextItem?.updatedAt ||
            node.data.context.updated_at ||
            new Date().toISOString(),
          metadata: {
            ...node.data.context.metadata,
            projectName:
              contextItem?.projectName ||
              node.data.context.metadata?.projectName,
          },
        };

        setSelectedContext(contextWithDates as Context);
        setIsModalOpen(true);
      } else {
        // 현재 표시된 컨텍스트에서 찾기
        const currentContexts = Object.values(groupedContexts).flatMap(
          group => group.contexts
        );
        const contextItem = currentContexts.find(ctx => ctx.id === node.id);
        if (contextItem) {
          // ContextItem을 모달용 Context로 변환
          const contextForModal: Context = {
            id: contextItem.id,
            name: contextItem.title || `Context ${contextItem.id.slice(0, 8)}`, // fallback for empty title
            description: contextItem.description || '', // ContextItem에서 description 가져오기
            context_type: contextItem.tags[0] || 'document',
            content: { text: contextItem.content || '' }, // 객체 형태로 text 필드에 저장
            version: contextItem.version || '1.0.0',
            is_active: true,
            document_ids: [],
            metadata: {
              tags: contextItem.tags || [],
              team: contextItem.team || '',
              projectId: contextItem.projectId,
              projectName: contextItem.projectName, // 프로젝트명 추가
            },
            created_at: contextItem.createdAt || new Date().toISOString(),
            updated_at: contextItem.updatedAt || new Date().toISOString(),
          };
          setSelectedContext(contextForModal);
          setIsModalOpen(true);
        }
      }
    },
    [navigate, groupedContexts]
  );

  // 줌 레벨 추적 및 업데이트
  // Zoom level will be tracked via ReactFlow onMove to avoid polling

  // 노드 하이라이트 효과 적용 (검색 포커싱 포함)
  const highlightedNodes = React.useMemo(() => {
    const activeNodeId = searchFocusedNodeId || selectedNodeId || hoveredNodeId;

    if (!activeNodeId) {
      // 선택된 노드나 호버된 노드가 없을 때는 모든 노드에 줌 레벨 및 접기 상태만 추가
      return nodes.map(node => ({
        ...node,
        data: {
          ...node.data,
          zoomLevel: currentZoom,
          // 프로젝트 노드인 경우 접기 상태 및 콜백 함수 추가
          ...(node.id.startsWith('project-')
            ? {
                isCollapsed: collapsedProjects.has(node.data.projectId),
                onToggleCollapse: handleToggleProjectCollapse,
                portalContainer: graphContainerRef.current,
              }
            : {}),
        },
        // 드래그 상태를 위한 데이터 속성 추가
        'data-dragging':
          isDragging && node.id.startsWith('project-') ? 'true' : 'false',
        'data-following':
          isDragging && !node.id.startsWith('project-') ? 'true' : 'false',
        'data-snap-back': !isDragging ? 'true' : 'false',
      }));
    }

    const connectedNodeIds = new Set<string>([activeNodeId]);
    const neighbors = adjacencyMap.get(activeNodeId);
    if (neighbors) {
      neighbors.forEach(id => connectedNodeIds.add(id));
    }

    return nodes.map(node => {
      const isProjectNode = node.id.startsWith('project-');
      const isConnectedToActiveProject =
        activeNodeId?.startsWith('project-') &&
        edges.some(
          edge => edge.source === activeNodeId && edge.target === node.id
        );

      const isConnected = connectedNodeIds.has(node.id);
      const isSearchFocused =
        searchFocusedNodeId && node.id === searchFocusedNodeId;

      // 검색 포커싱일 때는 더 강한 디밍 효과 적용
      const isDimmed = searchFocusedNodeId
        ? !isConnected && node.id !== searchFocusedNodeId
        : activeNodeId && !isConnected;

      return {
        ...node,
        data: {
          ...node.data,
          isHighlighted: isConnected,
          isSelected: node.id === selectedNodeId || isSearchFocused,
          isHovered: node.id === hoveredNodeId,
          isDimmed: isDimmed,
          isSearchFocused: isSearchFocused,
          zoomLevel: currentZoom,
          // 프로젝트 노드인 경우 접기 상태 및 콜백 함수 추가
          ...(isProjectNode
            ? {
                isCollapsed: collapsedProjects.has(node.data.projectId),
                onToggleCollapse: handleToggleProjectCollapse,
                portalContainer: graphContainerRef.current,
              }
            : {}),
        },
        // 드래그 상태를 위한 데이터 속성 추가
        'data-dragging': isDragging && isProjectNode ? 'true' : 'false',
        'data-following':
          isDragging && isConnectedToActiveProject ? 'true' : 'false',
        'data-snap-back': !isDragging ? 'true' : 'false',
        // 검색 포커싱을 위한 데이터 속성 추가
        'data-search-focused': isSearchFocused ? 'true' : 'false',
        'data-search-dimmed':
          searchFocusedNodeId && isDimmed ? 'true' : 'false',
        // 선택/하이라이트 상태를 위한 데이터 속성 추가
        'data-selected': node.id === selectedNodeId ? 'true' : 'false',
        'data-highlighted':
          isConnected && !isSearchFocused && node.id !== selectedNodeId
            ? 'true'
            : 'false',
        'data-hovered': node.id === hoveredNodeId ? 'true' : 'false',
        'data-project-selected':
          isProjectNode &&
          selectedNodeId?.startsWith('project-') &&
          selectedNodeId === node.id
            ? 'true'
            : 'false',
      };
    });
  }, [
    nodes,
    edges,
    selectedNodeId,
    hoveredNodeId,
    searchFocusedNodeId,
    currentZoom,
    collapsedProjects,
    handleToggleProjectCollapse,
    isDragging,
  ]);

  // 접기 상태를 고려한 노드 필터링
  const visibleNodes = React.useMemo(() => {
    return highlightedNodes.filter(node => {
      // 프로젝트 노드는 항상 표시
      if (node.id.startsWith('project-')) {
        return true;
      }

      // 컨텍스트 노드는 해당 프로젝트가 펼쳐진 경우에만 표시
      const projectId = node.data.projectId;
      if (projectId && collapsedProjects.has(projectId)) {
        return false; // 프로젝트가 접혀있으면 숨김
      }

      return true;
    });
  }, [highlightedNodes, collapsedProjects]);

  // 엣지 하이라이트 효과 적용 (검색 포커싱 포함)
  const visibleEdges = React.useMemo(() => {
    const activeNodeId = searchFocusedNodeId || selectedNodeId || hoveredNodeId;

    // Fast path: no active focus/selection/hover and no collapsed projects -> return original edges
    if (!activeNodeId && collapsedProjects.size === 0) {
      return edges;
    }

    // Filter edges when some projects are collapsed
    const filteredEdges =
      collapsedProjects.size === 0
        ? edges
        : edges.filter(edge => {
            if (edge.source.startsWith('project-')) {
              const projectId = edge.source.replace('project-', '');
              return !collapsedProjects.has(projectId);
            }
            // context-context edges must have both endpoints visible
            const sourceVisible = visibleNodes.some(n => n.id === edge.source);
            const targetVisible = visibleNodes.some(n => n.id === edge.target);
            return sourceVisible && targetVisible;
          });

    // No active focus -> return filtered edge objects as-is to preserve references
    if (!activeNodeId) {
      return filteredEdges;
    }

    // Active focus: compute visual states only for style feedback
    return filteredEdges.map(edge => {
      const isConnected =
        edge.source === activeNodeId || edge.target === activeNodeId;
      const isHovered =
        hoveredNodeId &&
        (edge.source === hoveredNodeId || edge.target === hoveredNodeId);
      const isSelected =
        selectedNodeId &&
        (edge.source === selectedNodeId || edge.target === selectedNodeId);
      const isSearchDimmed = Boolean(searchFocusedNodeId && !isConnected);

      return {
        ...edge,
        data: {
          ...edge.data,
          isHighlighted: isConnected,
          isDimmed: !isConnected,
          isHovered: Boolean(isHovered),
          isSelected: Boolean(isSelected),
          isDragging: isDragging,
          isSearchDimmed: isSearchDimmed,
        },
        className:
          `${edge.className || ''} ${isConnected ? 'edge-connected' : ''} ${
            isSelected ? 'edge-selected' : ''
          } ${isHovered ? 'edge-hovered' : ''}`.trim(),
        style: {
          ...edge.style,
          opacity: isSearchDimmed ? 0.02 : isConnected ? 1 : 0.2,
          strokeWidth: isSelected ? 4 : isHovered ? 3 : isConnected ? 2 : 1,
          stroke: isSelected
            ? '#f59e0b'
            : isHovered
              ? '#10b981'
              : edge.style?.stroke || '#6366f1',
        },
        type: edge.type || 'bezier',
        'data-search-dimmed': isSearchDimmed ? 'true' : 'false',
      };
    });
  }, [
    edges,
    selectedNodeId,
    hoveredNodeId,
    searchFocusedNodeId,
    collapsedProjects,
    visibleNodes,
    isDragging,
  ]);

  // 모달 닫기
  const handleCloseModal = useCallback(() => {
    setIsModalOpen(false);
    setSelectedContext(null);
  }, []);

  // 상세 페이지로 이동
  const handleNavigateToDetail = useCallback(
    (contextId: string) => {
      navigate(`/context/${contextId}`);
    },
    [navigate]
  );

  // 프로젝트 필터링된 데이터 계산
  const filteredGroupedContexts = React.useMemo(() => {
    return filterBySelectedProjects(groupedContexts, selectedProjectIds);
  }, [groupedContexts, selectedProjectIds]);

  // 필터링된 프로젝트의 컨텍스트만 표시
  const filteredContexts = React.useMemo(() => {
    return Object.values(filteredGroupedContexts).flatMap(
      group => group.contexts
    );
  }, [filteredGroupedContexts]);

  // 필터링된 데이터로 React Flow 업데이트 (Mock 프로젝트 데이터 우선 사용)
  React.useEffect(() => {
    // Mock 프로젝트 데이터가 있는 경우 우선 사용
    if (projects.length > 0 && Object.keys(groupedContexts).length > 0) {
      // 선택된 프로젝트가 없으면 모든 프로젝트를 표시
      let contextsToShow: typeof providerContexts = [];
      let visibleProjects = projects;

      if (selectedProjectIds.length > 0) {
        // 특정 프로젝트들이 선택된 경우 - 필터링된 데이터 사용
        contextsToShow = Object.values(filteredGroupedContexts).flatMap(
          group => group.contexts
        );
        visibleProjects = projects.filter(p =>
          selectedProjectIds.includes(p.id)
        );
      } else {
        // 아무것도 선택되지 않았거나 처음 로딩 시 - 모든 데이터 표시
        contextsToShow = Object.values(groupedContexts).flatMap(
          group => group.contexts
        );
        visibleProjects = projects;
      }

      // None 그룹 선택 시에만 미지정 컨텍스트 포함 (또는 전체 선택 상태)
      const includeUnassigned =
        selectedProjectIds.length === 0 || selectedProjectIds.includes('none');
      const unassignedContextItems = includeUnassigned
        ? (providerContexts || []).filter(item => !item.projectId)
        : [];
      const contextsIncludingUnassigned = [
        ...contextsToShow,
        ...unassignedContextItems,
      ];

      if (contextsIncludingUnassigned.length > 0) {
        const newFlowData = transformContextsToFlowData(
          contextsIncludingUnassigned,
          visibleProjects,
          selectedProjectIds
        );

        setFlowData(newFlowData);
        setNodes(newFlowData.nodes);

        // 초기 진입 시 에지 애니메이션을 위해 잠시 지연
        if (isInitialRender && newFlowData.edges.length > 0) {
          // 애니메이션 시작 가드 및 초기화
          setIsInitialRender(false);
          isAnimatingEdgesRef.current = true;
          // 기존 타이머 정리
          edgeAnimationTimeoutsRef.current.forEach(id => clearTimeout(id));
          edgeAnimationTimeoutsRef.current = [];
          addedEdgeIdsRef.current.clear();
          // 즉시 모든 에지를 표시하되 애니메이션 효과 적용
          setEdges(
            newFlowData.edges.map(edge => ({
              ...edge,
              className: `${edge.className ?? ''} edge-entrance`.trim(),
              style: {
                ...edge.style,
                // 초기 진입 시 모든 엣지에 짧은 강조 애니메이션 적용 (더 빠르게)
                strokeDasharray: '5, 5',
                animation: 'edge-flow 1.2s ease-in-out infinite',
                opacity: 0.9,
              },
            }))
          );

          // 2초 후 정상 상태로 전환
          const normalizeTimeout = window.setTimeout(() => {
            setEdges(prevEdges =>
              prevEdges.map(e => {
                const keepAnimated = (e as any).data?.keepAnimated;
                if (keepAnimated) {
                  // 연결성 강조용 엣지는 점선과 흐르는 애니메이션 유지
                  return {
                    ...e,
                    className:
                      `${(e.className ?? '').replace('edge-entrance', '').trim()} edge-flowing connection-highlight`.trim(),
                    style: {
                      ...e.style,
                      strokeDasharray: '6, 6',
                      animation: 'edge-flow 1.5s linear infinite',
                      opacity: 1,
                    },
                  };
                }
                return {
                  ...e,
                  className: (e.className ?? '')
                    .replace('edge-entrance', '')
                    .trim(),
                  style: {
                    ...e.style,
                    strokeDasharray: 'none',
                    animation: 'none',
                    opacity: 1,
                  },
                };
              })
            );
            isAnimatingEdgesRef.current = false;
          }, 2000);
          edgeAnimationTimeoutsRef.current.push(normalizeTimeout);
        } else {
          setEdges(newFlowData.edges);
        }

        // 데이터가 로딩된 후 자동으로 전체 뷰로 조정
        setTimeout(
          () => {
            fitView({ duration: 800, padding: 0.2 });
          },
          isInitialRender ? 1000 : 100
        ); // 초기 렌더링 시 더 긴 지연
      } else {
        // 선택된 프로젝트가 있지만 컨텍스트가 없는 경우
        setFlowData({
          nodes: [],
          edges: [],
          stats: {
            nodeCount: 0,
            edgeCount: 0,
            clusters: 0,
            averageConnections: 0,
          },
        });
        setNodes([]);
        setEdges([]);
      }
      // cleanup to avoid duplicate timers and edges
      return () => {
        edgeAnimationTimeoutsRef.current.forEach(id => clearTimeout(id));
        edgeAnimationTimeoutsRef.current = [];
        isAnimatingEdgesRef.current = false;
      };
    }
  }, [
    filteredContexts,
    filteredGroupedContexts,
    selectedProjectIds,
    projects,
    groupedContexts,
    setNodes,
    setEdges,
    fitView,
  ]);

  // Reset graph state
  const resetGraphState = useCallback(() => {
    setFlowData(null);
    setNodes([]);
    setEdges([]);
  }, [setNodes, setEdges]);

  // enforce API mode once
  useEffect(() => {
    setServiceMode('api');
  }, []);

  const handleRefresh = () => {
    setIsInitialRender(true); // 애니메이션 재실행을 위해 초기 상태로 리셋
    loadProjectData();
  };

  const handleReset = () => {
    resetGraphState();
    loadProjectData();
  };

  // 그래프 컨트롤 함수들
  const handleResetZoom = useCallback(() => {
    fitView({ duration: 800 });
  }, [fitView]);

  const handleCenterGraph = useCallback(() => {
    if (nodes.length > 0) {
      const centerNode = nodes[0];
      setCenter(centerNode.position.x, centerNode.position.y, {
        zoom: 1,
        duration: 800,
      });
    }
  }, [nodes, setCenter]);

  // 전체화면 토글
  const handleToggleFullscreen = useCallback(() => {
    const elem = graphContainerRef.current;
    if (!elem) return;

    if (!document.fullscreenElement) {
      if (elem.requestFullscreen) {
        elem.requestFullscreen().catch(() => {});
      }
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Statistics calculation functions
  const getTotalDocuments = useCallback(() => {
    if (selectedProjectIds.length === 0) {
      // All projects selected
      return Object.values(groupedContexts).reduce(
        (total, group) => total + group.contexts.length,
        0
      );
    } else {
      // Specific projects selected
      return Object.values(filteredGroupedContexts).reduce(
        (total, group) => total + group.contexts.length,
        0
      );
    }
  }, [groupedContexts, filteredGroupedContexts, selectedProjectIds]);

  const getTotalConnections = useCallback(() => {
    return edges.length;
  }, [edges]);

  // 'none' 프로젝트를 제외한 실제 프로젝트 목록
  const realProjects = React.useMemo(() => {
    return projects.filter(p => p.id !== 'none');
  }, [projects]);

  const selectedProjects = React.useMemo(() => {
    if (selectedProjectIds.length === 0) {
      return realProjects; // All real projects when none specifically selected
    }
    return realProjects.filter(p => selectedProjectIds.includes(p.id));
  }, [realProjects, selectedProjectIds]);

  // 실제 선택된 프로젝트 개수 (None 제외)
  const selectedRealProjectCount = React.useMemo(() => {
    return selectedProjectIds.filter(id => id !== 'none').length;
  }, [selectedProjectIds]);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-6 py-4">
        {/* ARIA Live Region for Announcements */}
        <div
          aria-live="polite"
          aria-atomic="true"
          className="sr-only"
          id="graph-state-announcer"
        >
          {selectedProjectIds.length === 0
            ? '모든 프로젝트가 선택되었습니다'
            : `${selectedProjectIds.length}개 프로젝트가 선택되었습니다`}
        </div>
        {/* Compact Header - Context Hub Design System */}
        <motion.header
          className="mb-3"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
          role="banner"
          aria-label="Graph View Header"
        >
          <div className="flex items-center justify-between py-2 flex-wrap gap-4 lg:gap-0">
            {/* Title */}
            <motion.div
              className="flex items-center gap-3 min-w-0 flex-shrink-0"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.1, ease: 'easeOut' }}
            >
              <Network
                className="w-6 h-6 sm:w-7 sm:h-7 text-emerald-600"
                aria-hidden="true"
              />
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 truncate">
                Knowledge Graph
              </h1>
            </motion.div>

            {/* Filters and Controls - 세 번째 등장 */}
            <motion.div
              className="flex items-center gap-2 flex-wrap sm:flex-nowrap"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.2, ease: 'easeOut' }}
              role="toolbar"
              aria-label="Graph Controls and Filters"
            >
              {/* Project Filter */}
              <Popover
                open={isProjectFilterOpen}
                onOpenChange={setIsProjectFilterOpen}
              >
                <PopoverTrigger asChild>
                  <FilterButton
                    disabled={projectsLoading}
                    active={selectedProjectIds.length > 0}
                    aria-expanded={isProjectFilterOpen}
                    aria-haspopup="listbox"
                    aria-label={`프로젝트 필터: ${selectedRealProjectCount === 0 || selectedRealProjectCount === realProjects.length ? '모든 프로젝트' : `${selectedRealProjectCount}개 프로젝트 선택됨`}`}
                  >
                    <FolderOpen className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {selectedRealProjectCount === 0 ||
                      selectedRealProjectCount === realProjects.length
                        ? 'All Projects'
                        : `${selectedRealProjectCount} selected`}
                    </span>
                    <ChevronDown
                      className="w-3 h-3 text-gray-400"
                      aria-hidden="true"
                    />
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
                            if (
                              selectedRealProjectCount === realProjects.length
                            ) {
                              // 모든 실제 프로젝트가 선택된 상태 → 빈 배열로 리셋
                              setSelectedProjectIds([]);
                            } else {
                              // 모든 프로젝트 선택 (None 포함)
                              setSelectedProjectIds(projects.map(p => p.id));
                            }
                          }}
                          className="hover:bg-gray-50"
                        >
                          <div className="flex items-center w-full">
                            <div className="flex items-center gap-3 flex-1">
                              <div className="flex items-center justify-center w-5 h-5">
                                {selectedRealProjectCount === 0 ||
                                selectedRealProjectCount ===
                                  realProjects.length ? (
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
                          const isSelected = selectedProjectIds.includes(
                            project.id
                          );
                          const projectColor =
                            project.id === 'none'
                              ? '#64748b'
                              : getProjectColor(project.id);
                          return (
                            <CommandItem
                              key={project.id}
                              onSelect={() => {
                                if (isSelected) {
                                  setSelectedProjectIds(
                                    selectedProjectIds.filter(
                                      (id: string) => id !== project.id
                                    )
                                  );
                                } else {
                                  setSelectedProjectIds([
                                    ...selectedProjectIds,
                                    project.id,
                                  ]);
                                }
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

              {/* Refresh Button */}
              <FilterButton
                onClick={handleRefresh}
                disabled={projectsLoading}
                aria-label="그래프 데이터 새로고침"
              >
                <RefreshCw
                  className={`w-4 h-4 text-gray-600 ${projectsLoading ? 'animate-spin' : ''}`}
                />
                <span>Refresh</span>
              </FilterButton>
            </motion.div>
          </div>
        </motion.header>

        {/* Error Alert */}
        {projectsError && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl">
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0">
                <AlertTriangle className="w-5 h-5 text-red-600" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-red-800 font-medium mb-1">
                  그래프 데이터 로딩 실패
                </div>
                <div className="text-red-700 text-sm mb-3">{projectsError}</div>
                <div className="text-red-600 text-xs mb-3">
                  {selectedWorkspace ? (
                    <>
                      현재 워크스페이스:{' '}
                      <strong>{selectedWorkspace.name}</strong>
                      <br />
                      해당 워크스페이스의 프로젝트와 컨텍스트만 표시됩니다.
                      데이터가 없거나 접근 권한이 없을 수 있습니다.
                    </>
                  ) : (
                    '전체 모드: 모든 프로젝트와 컨텍스트를 표시합니다.'
                  )}
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleRefresh}
                    disabled={projectsLoading}
                    className="border-red-300 text-red-700 hover:bg-red-100"
                  >
                    <RefreshCw className="w-3 h-3 mr-1" />
                    다시 시도
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleReset}
                    disabled={projectsLoading}
                    className="border-red-300 text-red-700 hover:bg-red-100"
                  >
                    <RotateCcw className="w-3 h-3 mr-1" />
                    Reset
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => navigate('/upload')}
                    className="bg-red-600 hover:bg-red-700 text-white"
                  >
                    <Upload className="w-3 h-3 mr-1" />
                    Upload Documents
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Statistics Section */}
        <motion.section
          className="mb-4"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          role="region"
          aria-label="그래프 통계 정보"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Documents Stats */}
            <div
              className="bg-gradient-to-br from-white to-gray-50/50 rounded-xl border border-gray-200/60 p-4 shadow-sm hover:shadow-md transition-all duration-300"
              role="group"
              aria-label={`문서 통계: ${projectsLoading ? '로딩 중' : `${getTotalDocuments()}개의 문서`}`}
            >
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center"
                  aria-hidden="true"
                >
                  <FileText className="w-5 h-5 text-emerald-600" />
                </div>
                <div className="flex-1">
                  <div
                    className="text-xl sm:text-2xl font-bold text-gray-900"
                    aria-live="polite"
                  >
                    {projectsLoading ? (
                      <div
                        className="h-6 w-8 bg-gray-200 rounded animate-pulse"
                        aria-label="로딩 중"
                      />
                    ) : (
                      getTotalDocuments()
                    )}
                  </div>
                  <div className="text-sm text-gray-600">Documents</div>
                </div>
              </div>
            </div>

            {/* Connections Stats */}
            <div
              className="bg-gradient-to-br from-white to-gray-50/50 rounded-xl border border-gray-200/60 p-4 shadow-sm hover:shadow-md transition-all duration-300"
              role="group"
              aria-label={`연결 통계: ${projectsLoading ? '로딩 중' : `${getTotalConnections()}개의 연결`}`}
            >
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center"
                  aria-hidden="true"
                >
                  <GitBranch className="w-5 h-5 text-blue-600" />
                </div>
                <div className="flex-1">
                  <div
                    className="text-xl sm:text-2xl font-bold text-gray-900"
                    aria-live="polite"
                  >
                    {projectsLoading ? (
                      <div
                        className="h-6 w-8 bg-gray-200 rounded animate-pulse"
                        aria-label="로딩 중"
                      />
                    ) : (
                      getTotalConnections()
                    )}
                  </div>
                  <div className="text-sm text-gray-600">Connections</div>
                </div>
              </div>
            </div>

            {/* Selected Projects Stats */}
            <div
              className="bg-gradient-to-br from-white to-gray-50/50 rounded-xl border border-gray-200/60 p-4 shadow-sm hover:shadow-md transition-all duration-300"
              role="group"
              aria-label={`선택된 프로젝트: ${selectedProjects.length}개`}
            >
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center"
                  aria-hidden="true"
                >
                  <FolderOpen className="w-5 h-5 text-purple-600" />
                </div>
                <div className="flex-1">
                  <div
                    className="text-xl sm:text-2xl font-bold text-gray-900"
                    aria-live="polite"
                  >
                    {selectedProjects.length}
                  </div>
                  <div className="text-sm text-gray-600">Selected Projects</div>
                </div>
              </div>
            </div>
          </div>
        </motion.section>

        {/* Main Graph Card */}
        <motion.div
          className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4, ease: 'easeOut' }}
        >
          <div className="border-b border-gray-100 bg-gray-50/30">
            <div className="px-6 py-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center">
                    <Network className="w-5 h-5 text-emerald-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">
                      Knowledge Graph
                    </h3>
                    <p className="text-sm text-gray-600 mt-0.5">
                      Interactive visualization of documents and relationships
                    </p>
                  </div>
                </div>

                {/* Graph Controls */}
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2 border-r border-gray-200 pr-3">
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={projectsLoading || projects.length === 0}
                      onClick={handleResetZoom}
                      className="gap-2 hover:bg-gray-100"
                    >
                      <Network className="w-4 h-4" />
                      Reset View
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={projectsLoading || projects.length === 0}
                      onClick={handleCenterGraph}
                      className="gap-2 hover:bg-gray-100"
                    >
                      <Settings className="w-4 h-4" />
                      Center
                    </Button>
                  </div>

                  {(selectedNodeId || hoveredNodeId || searchFocusedNodeId) && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-2 border-blue-300 text-blue-700 hover:bg-blue-50"
                      onClick={() => {
                        setSelectedNodeId(null);
                        setHoveredNodeId(null);
                        setSearchFocusedNodeId(null);
                      }}
                    >
                      <Network className="w-4 h-4" />
                      {searchFocusedNodeId
                        ? 'Clear Search Focus'
                        : 'Clear Selection'}
                    </Button>
                  )}

                  <Button
                    variant="ghost"
                    size="sm"
                    className="gap-2 hover:bg-gray-100"
                    onClick={handleToggleFullscreen}
                  >
                    <Maximize2 className="w-4 h-4" />
                    {isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
                  </Button>
                </div>
              </div>
            </div>
          </div>

          <div
            ref={graphContainerRef}
            className="h-[calc(100vh-320px)] min-h-[600px] relative"
          >
            {projectsLoading ? (
              <div className="h-full flex items-center justify-center">
                <div className="text-center space-y-4">
                  <div className="w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
                  <p className="text-gray-600">Loading projects from API...</p>
                </div>
              </div>
            ) : projects.length === 0 ||
              Object.keys(groupedContexts).length === 0 ? (
              <div className="h-full flex items-center justify-center">
                <div className="text-center space-y-4 max-w-md">
                  <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto">
                    <Network className="w-8 h-8 text-gray-400" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-lg font-semibold text-gray-800">
                      No Graph Data Available
                    </h3>
                    <p className="text-gray-600">
                      Upload some documents to see relationships and connections
                      in your knowledge base.
                    </p>
                  </div>
                  <Button
                    className="bg-emerald-600 hover:bg-emerald-700 gap-2"
                    onClick={() => navigate('/upload')}
                  >
                    <Upload className="w-4 h-4" />
                    Upload Documents
                  </Button>
                </div>
              </div>
            ) : (
              <div className="h-full w-full relative">
                <EdgeMarkerDefinitions />
                <ReactFlow
                  nodes={visibleNodes}
                  edges={visibleEdges}
                  onNodesChange={onNodesChange}
                  onEdgesChange={onEdgesChangeHandler}
                  onConnect={onConnect}
                  onNodeClick={onNodeClick}
                  onNodeMouseEnter={onNodeMouseEnter}
                  onNodeMouseLeave={onNodeMouseLeave}
                  onMove={(_e, viewport) => {
                    if (viewport && typeof viewport.zoom === 'number') {
                      setCurrentZoom(viewport.zoom);
                    }
                  }}
                  nodeTypes={nodeTypes}
                  edgeTypes={edgeTypes}
                  connectionLineType={ConnectionLineType.Bezier}
                  defaultEdgeOptions={{
                    type: 'bezier',
                    style: {
                      strokeWidth: 2,
                      stroke: '#6366f1',
                    },
                    markerEnd: {
                      type: MarkerType.ArrowClosed,
                      width: 20,
                      height: 20,
                      color: '#6366f1',
                    },
                  }}
                  fitView
                  fitViewOptions={{
                    padding: 0.2,
                    includeHiddenNodes: false,
                    minZoom: 0.2,
                    maxZoom: 1.5,
                  }}
                  minZoom={0.2}
                  maxZoom={2}
                  zoomOnScroll={true}
                  panOnDrag={true}
                  attributionPosition="bottom-left"
                  className="obsidian-graph"
                  data-dragging={isDragging}
                  nodesDraggable={true}
                  nodesConnectable={false}
                  elementsSelectable={true}
                  onPaneClick={() => {
                    setSelectedNodeId(null);
                    setHoveredNodeId(null);
                    setSearchFocusedNodeId(null);
                  }}
                >
                  <Controls
                    position="top-left"
                    className="bg-white/80 backdrop-blur-sm border border-gray-200 rounded-lg"
                  />
                  <MiniMap
                    position="bottom-right"
                    nodeColor="#64748b"
                    nodeStrokeWidth={2}
                    zoomable
                    pannable
                    className="bg-white/80 backdrop-blur-sm border border-gray-200 rounded-lg"
                  />
                  <Background
                    variant={BackgroundVariant.Dots}
                    gap={24}
                    size={1}
                    color="#e2e8f0"
                    className="opacity-30"
                  />

                  {/* Graph Search Box */}
                  <div className="absolute top-4 right-4 z-10">
                    <div className="w-80">
                      <SearchBox
                        nodes={getSearchableNodes()}
                        onResultSelect={handleSearchNodeSelect}
                        placeholder="Search in graph..."
                        className="bg-white/95 backdrop-blur-sm border border-gray-200 shadow-lg rounded-xl"
                      />
                    </div>
                  </div>

                  {/* Graph Usage Instructions */}
                  <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 z-10">
                    <div className="bg-white/95 backdrop-blur-sm border border-gray-200 rounded-xl px-4 py-2 shadow-lg">
                      <div className="flex items-center gap-4 text-sm text-gray-600">
                        <div className="flex items-center gap-2">
                          <div className="w-4 h-4 rounded-full bg-blue-100 flex items-center justify-center">
                            <svg
                              className="w-2.5 h-2.5 text-blue-600"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7"
                              />
                            </svg>
                          </div>
                          <span>마우스 스크롤: 확대/축소</span>
                        </div>
                        <div className="w-px h-4 bg-gray-300"></div>
                        <div className="flex items-center gap-2">
                          <div className="w-4 h-4 rounded-full bg-emerald-100 flex items-center justify-center">
                            <svg
                              className="w-2.5 h-2.5 text-emerald-600"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122"
                              />
                            </svg>
                          </div>
                          <span>드래그: 이동</span>
                        </div>
                        <div className="w-px h-4 bg-gray-300"></div>
                        <div className="flex items-center gap-2">
                          <div className="w-4 h-4 rounded-full bg-purple-100 flex items-center justify-center">
                            <svg
                              className="w-2.5 h-2.5 text-purple-600"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M7 4V2a1 1 0 011-1h3a1 1 0 011 1v2h4a1 1 0 011 1v3a1 1 0 01-1 1h-2v4a1 1 0 01-1 1H8a1 1 0 01-1-1V9H5a1 1 0 01-1-1V5a1 1 0 011-1h2z"
                              />
                            </svg>
                          </div>
                          <span>프로젝트 클릭: 접기/펼치기</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </ReactFlow>
              </div>
            )}
          </div>
        </motion.div>
      </div>

      {/* Context Detail Modal */}
      <ContextDetailModal
        context={selectedContext}
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onNavigateToDetail={handleNavigateToDetail}
      />

      {/* Enhanced Graph Styles */}
      <style>{`
        /* Fade in animations */
        @keyframes fadeInUp {
          0% {
            opacity: 0;
            transform: translateY(10px);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
          }
        }

        /* Project Tag Filter Styles */
        .project-tag-filter {
          animation: tagSlideIn 0.2s ease-out;
        }
        
        @keyframes tagSlideIn {
          from {
            opacity: 0;
            transform: translateY(-4px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        .project-filter-tag {
          transition: all 0.15s ease-in-out;
        }
        
        .project-filter-tag:hover {
          transform: translateY(-1px);
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
          filter: brightness(1.1);
        }

        .obsidian-graph .react-flow__edge-path {
          stroke-linecap: round;
        }
        
        .obsidian-node {
          backdrop-filter: blur(8px);
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }
        
        .obsidian-node:hover {
          transform: scale(1.05);
        }
        
                /* Enhanced node animations for smooth dragging */
        .react-flow__node {
          transition: transform 0.2s cubic-bezier(0.25, 0.46, 0.45, 0.94);
        }

        .react-flow__node.dragging,
        .react-flow__node[data-dragging="true"],
        .react-flow__node[data-following="true"] {
          transition: none !important;
          animation: none !important;
        }

        .react-flow__node[data-dragging="true"] {
          z-index: 1000;
          transform: scale(1.05);
          filter: drop-shadow(0 8px 25px rgba(0, 0, 0, 0.15));
        }

        /* Context node smooth follow animation - only when not dragging */
        .react-flow__node[data-following="true"]:not([data-dragging="true"]) {
          transition: transform 0.25s cubic-bezier(0.25, 0.46, 0.45, 0.94),
                      opacity 0.2s ease;
          transform-origin: center;
        }

        /* Elastic snap-back effect when drag ends */
        .react-flow__node[data-snap-back="true"]:not([data-dragging="true"]):not([data-following="true"]) {
          transition: transform 0.4s cubic-bezier(0.68, -0.55, 0.265, 1.55);
        }
        
         /* flowing edges to emphasize connectivity (faster) */
         .edge-flowing {
           stroke-dasharray: 6, 6;
           animation: edge-flow 1.5s linear infinite;
         }

          @keyframes edge-flow {
            0% {
              stroke-dashoffset: 12;
            }
            100% {
              stroke-dashoffset: 0;
            }
          }
        
          .edge-entrance {
            stroke-dasharray: 5, 5;
            animation: edge-flow 1.2s ease-in-out infinite;
          }
        
        .connection-highlight {
          filter: drop-shadow(0 2px 8px rgba(99, 102, 241, 0.3));
        }
        
                        /* 안정적인 에지 애니메이션 - 깜빡임 방지 */
        .react-flow__edge {
          transition: stroke 0.2s ease, stroke-width 0.2s ease, opacity 0.2s ease;
        }
        
        .react-flow__edge.edge-connected {
          transition: stroke 0.15s ease, stroke-width 0.15s ease;
        }
        
        .react-flow__edge.edge-selected {
          filter: drop-shadow(0 2px 8px rgba(245, 158, 11, 0.4));
        }
        
        .react-flow__edge.edge-hovered {
          filter: drop-shadow(0 2px 8px rgba(16, 185, 129, 0.4));
        }
        
        /* 드래그 중에도 부드러운 애니메이션 유지 */
        .obsidian-graph[data-dragging="true"] .react-flow__edge {
          transition: none !important;
        }
        
        /* Force GPU acceleration for smoother edge rendering */
        .react-flow__edge.dragging-active .react-flow__edge-path {
          transform: translateZ(0);
          backface-visibility: hidden;
          perspective: 1000px;
        }

        /* Enhanced edge animations during drag */
        .react-flow__edge.dragging-connected {
          stroke-width: 3;
          stroke: #3b82f6;
          filter: drop-shadow(0 2px 8px rgba(59, 130, 246, 0.4));
        }

        /* Active dragging edges - immediate response */
        .react-flow__edge.dragging-active {
          stroke-width: 3;
          stroke: #3b82f6;
          filter: drop-shadow(0 3px 12px rgba(59, 130, 246, 0.5));
        }

        /* Enhanced smooth bezier curve for dragging edges */
        .react-flow__edge.dragging-active .react-flow__edge-path {
          stroke-linecap: round;
          stroke-linejoin: round;
        }

        /* Smooth bezier curve animations - only when NOT dragging */
        .react-flow__edge-path:not(.dragging-active):not(.dragging-connected) {
          transition: stroke-dasharray 0.3s ease, stroke-width 0.2s ease;
          stroke-linecap: round;
          stroke-linejoin: round;
        }

        /* Bezier curve specific enhancements */
        .react-flow__edge[data-type="bezier"] .react-flow__edge-path {
          filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.1));
        }

        .react-flow__edge.dragging-active[data-type="bezier"] .react-flow__edge-path {
          filter: drop-shadow(0 2px 4px rgba(59, 130, 246, 0.2));
        }

        /* Search focus effects */
        .react-flow__node[data-search-focused="true"] {
          transform: scale(1.15);
          z-index: 1000;
          filter: drop-shadow(0 0 30px rgba(5,150,105,0.6)) brightness(1.2);
        }

        /* Selected/highlighted node effects */
        .react-flow__node[data-selected="true"] {
          z-index: 999 !important;
          transform: scale(1.1);
          filter: drop-shadow(0 0 25px rgba(59,130,246,0.5)) brightness(1.15);
        }

        .react-flow__node[data-highlighted="true"] {
          z-index: 998 !important;
          filter: drop-shadow(0 0 20px rgba(16,185,129,0.4)) brightness(1.1);
        }

        .react-flow__node[data-hovered="true"] {
          z-index: 996 !important;
          transform: scale(1.05);
          filter: drop-shadow(0 0 15px rgba(99,102,241,0.4)) brightness(1.05);
        }

        /* Project node selection effects */
        .react-flow__node[data-project-selected="true"] {
          z-index: 997 !important;
          transform: scale(1.08);
          filter: drop-shadow(0 0 30px rgba(245,158,11,0.6)) brightness(1.2);
        }

        /* Dragging node effects */
        .react-flow__node[data-dragging="true"] {
          z-index: 1001 !important;
          transform: scale(1.15);
          filter: drop-shadow(0 0 35px rgba(0,0,0,0.3)) brightness(1.1);
        }

        .react-flow__node[data-search-dimmed="true"] {
          opacity: 0.05;
          filter: grayscale(1) blur(1.2px);
          transform: scale(0.9);
        }

        .react-flow__edge[data-search-dimmed="true"] {
          opacity: 0.03;
          stroke-width: 0.5;
        }

        /* Smooth edge transitions when drag ends */
        .react-flow__edge:not(.dragging-active):not(.dragging-connected) .react-flow__edge-path {
          transition: all 0.3s cubic-bezier(0.25, 0.46, 0.45, 0.94);
        }

        /* Global dragging state - remove ALL animations */
        .obsidian-graph[data-dragging="true"] .react-flow__edge,
        .obsidian-graph[data-dragging="true"] .react-flow__edge *,
        .obsidian-graph[data-dragging="true"] .react-flow__node,
        .obsidian-graph[data-dragging="true"] .react-flow__node * {
          transition: none !important;
          animation: none !important;
        }
      `}</style>
    </div>
  );
}

// ReactFlowProvider로 래핑된 메인 컴포넌트
export function GraphViewPage() {
  return (
    <ReactFlowProvider>
      <GraphViewPageContent />
    </ReactFlowProvider>
  );
}
