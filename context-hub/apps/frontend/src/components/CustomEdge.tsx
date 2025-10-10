import { EdgeProps, getBezierPath, getSmoothStepPath, BaseEdge, EdgeLabelRenderer, Position } from 'reactflow';
import { getNodeStyleTheme } from '../utils/nodeStyles';

interface CustomEdgeData {
  relationship?: {
    type: 'document_shared' | 'type_related' | 'temporal' | 'metadata' | 'project_membership';
    weight: number;
    reasons: string[];
  };
  sourceContext?: any;
  targetContext?: any;
  sourceType?: string;
  targetType?: string;
  animated?: boolean;
  edgeType?: 'hub-spoke' | 'context-context' | 'bundled';
  bundledEdges?: string[];
  bundleGroup?: string;
  isMainBundle?: boolean;
  zoomLevel?: number;
  projectColor?: string;
  pathType?: 'smooth' | 'straight' | 'smoothstep';
  bundleOffset?: number;
}

/**
 * 관계 타입별 엣지 스타일 정의 - 개선된 색상 팔레트
 */
const EDGE_STYLES = {
  project_membership: {
    stroke: '#059669', // emerald-600
    strokeWidth: 3,
    strokeDasharray: 'none',
    opacity: 0.8,
    markerEnd: 'url(#arrow-emerald)',
    animated: false,
    pathType: 'smoothstep'
  },
  document_shared: {
    stroke: '#3b82f6', // blue-500
    strokeWidth: 2.5,
    strokeDasharray: 'none',
    opacity: 0.7,
    markerEnd: 'url(#arrow-blue)',
    animated: true,
    pathType: 'smooth'
  },
  type_related: {
    stroke: '#8b5cf6', // violet-500
    strokeWidth: 2,
    strokeDasharray: '8,4',
    opacity: 0.6,
    markerEnd: 'url(#arrow-purple)',
    animated: false,
    pathType: 'smooth'
  },
  temporal: {
    stroke: '#f59e0b', // amber-500
    strokeWidth: 2,
    strokeDasharray: '6,3',
    opacity: 0.7,
    markerEnd: 'url(#arrow-amber)',
    animated: true,
    pathType: 'smooth'
  },
  metadata: {
    stroke: '#10b981', // emerald-500
    strokeWidth: 1.5,
    strokeDasharray: '12,3',
    opacity: 0.6,
    markerEnd: 'url(#arrow-emerald)',
    animated: false,
    pathType: 'smooth'
  },
  default: {
    stroke: '#6b7280', // gray-500
    strokeWidth: 2,
    strokeDasharray: 'none',
    opacity: 0.5,
    markerEnd: 'url(#arrow-gray)',
    animated: false,
    pathType: 'smooth'
  }
};

/**
 * 가중치와 번들링에 따른 스타일 조정
 */
const getAdjustedStyle = (
  weight: number, 
  baseStyle: any, 
  isBundle: boolean,
  bundleCount: number = 1,
  zoomLevel: number = 1
) => {
  // 기본 가중치 조정
  let adjustedWidth = baseStyle.strokeWidth * weight;
  let adjustedOpacity = Math.min(0.9, baseStyle.opacity + (weight * 0.2));

  // 번들링 조정
  if (isBundle && bundleCount > 1) {
    // 번들된 엣지는 더 굵게, 번들 수에 따라 조정
    adjustedWidth = Math.max(adjustedWidth, 2 + Math.log2(bundleCount));
    adjustedOpacity = Math.min(0.95, adjustedOpacity + (bundleCount * 0.1));
  }

  // 줌 레벨 조정
  if (zoomLevel < 0.5) {
    adjustedWidth *= 0.7;
    adjustedOpacity *= 0.8;
  } else if (zoomLevel > 1.5) {
    adjustedWidth *= 1.2;
  }

  return {
    ...baseStyle,
    strokeWidth: Math.max(1, adjustedWidth),
    opacity: Math.max(0.3, adjustedOpacity)
  };
};

/**
 * 엣지 번들링 시 오프셋 계산
 */
function calculateBundleOffset(bundleIndex: number, totalBundles: number, bundleSpacing: number = 12): number {
  if (totalBundles <= 1) return 0;
  
  const maxOffset = (totalBundles - 1) * bundleSpacing / 2;
  return (bundleIndex * bundleSpacing) - maxOffset;
}

/**
 * SmoothStep 경로를 위한 제어점 계산
 */
function calculateSmoothStepPath(
  sourceX: number,
  sourceY: number,
  targetX: number,
  targetY: number,
  offset: number = 0
) {
  const [path] = getSmoothStepPath({
    sourceX,
    sourceY,
    sourcePosition: Position.Right,
    targetX,
    targetY,
    targetPosition: Position.Left,
    borderRadius: 15,
    offset,
  });
  return path;
}

export function CustomEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
  selected,
}: EdgeProps<CustomEdgeData>) {
  const relationshipType = data?.relationship?.type || 'default';
  const weight = data?.relationship?.weight || 0.5;
  const sourceType = data?.sourceType || 'default';
  const targetType = data?.targetType || 'default';
  const edgeType = data?.edgeType || 'context-context';
  const bundledEdges = data?.bundledEdges || [];
  const isMainBundle = data?.isMainBundle || false;
  const zoomLevel = data?.zoomLevel || 1;
  const projectColor = data?.projectColor;
  const bundleOffset = data?.bundleOffset || 0;

  // 스타일 결정
  const baseStyle = EDGE_STYLES[relationshipType] || EDGE_STYLES.default;
  const pathType = data?.pathType || baseStyle.pathType || 'smooth';
  const edgeStyle = getAdjustedStyle(
    weight, 
    baseStyle, 
    bundledEdges.length > 1,
    bundledEdges.length,
    zoomLevel
  );

  // 엣지 경로 계산 - 타입에 따라 다른 경로 사용
  let edgePath: string;
  let labelX: number;
  let labelY: number;

  if (pathType === 'smoothstep' || edgeType === 'hub-spoke') {
    // SmoothStep 경로 (프로젝트-컨텍스트 연결에 적합)
    edgePath = calculateSmoothStepPath(sourceX, sourceY, targetX, targetY, bundleOffset);
    labelX = (sourceX + targetX) / 2;
    labelY = (sourceY + targetY) / 2;
  } else {
    // Bezier 경로 (컨텍스트 간 연결에 적합)
    const curvature = pathType === 'straight' ? 0 : 0.25;
    [edgePath, labelX, labelY] = getBezierPath({
      sourceX,
      sourceY,
      sourcePosition,
      targetX,
      targetY,
      targetPosition,
      curvature,
    });
  }

  // 소스와 타겟 노드의 테마 색상 가져오기
  const sourceTheme = getNodeStyleTheme(sourceType);
  const targetTheme = getNodeStyleTheme(targetType);

  // 색상 결정 - 프로젝트 색상 우선, 그 다음 관계 타입
  let strokeColor = edgeStyle.stroke;
  if (edgeType === 'hub-spoke' && projectColor) {
    strokeColor = projectColor;
  }

  // 그라데이션 ID 생성
  const gradientId = `gradient-${id}`;
  const sourceColor = edgeType === 'hub-spoke' && projectColor ? projectColor : sourceTheme.border;
  const targetColor = targetTheme.border;

  // 최종 스타일
  const finalStyle = {
    ...edgeStyle,
    stroke: bundledEdges.length > 1 ? `url(#${gradientId})` : strokeColor,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    ...(selected && {
      strokeWidth: edgeStyle.strokeWidth + 1.5,
      opacity: Math.min(0.95, edgeStyle.opacity + 0.25),
      filter: 'drop-shadow(0 0 8px rgba(59, 130, 246, 0.6))'
    }),
  };

  // 번들 라벨 표시 여부
  const shouldShowBundleLabel = isMainBundle && bundledEdges.length > 1 && zoomLevel > 0.8;

  return (
    <>
      {/* SVG Definitions */}
      <defs>
        {/* 그라데이션 (번들링된 엣지용) */}
        <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={sourceColor} stopOpacity={edgeStyle.opacity} />
          <stop offset="50%" stopColor={strokeColor} stopOpacity={edgeStyle.opacity * 1.2} />
          <stop offset="100%" stopColor={targetColor} stopOpacity={edgeStyle.opacity} />
        </linearGradient>

        {/* 화살표 마커 */}
        <marker
          id={`arrow-${relationshipType}-${id}`}
          markerWidth="12"
          markerHeight="12"
          refX="10"
          refY="4"
          orient="auto"
          markerUnits="strokeWidth"
        >
          <path
            d="M0,0 L0,8 L12,4 z"
            fill={bundledEdges.length > 1 ? targetColor : strokeColor}
            opacity={edgeStyle.opacity}
          />
        </marker>

        {/* 선택된 엣지용 글로우 효과 */}
        {selected && (
          <filter id={`glow-${id}`} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="4" result="coloredBlur"/>
            <feMerge>
              <feMergeNode in="coloredBlur"/>
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>
        )}

        {/* 번들링 효과용 패턴 */}
        {bundledEdges.length > 1 && (
          <pattern id={`bundle-pattern-${id}`} patternUnits="userSpaceOnUse" width="20" height="4">
            <rect width="20" height="4" fill="none"/>
            <circle cx="2" cy="2" r="1" fill={strokeColor} opacity="0.4"/>
            <circle cx="6" cy="2" r="1" fill={strokeColor} opacity="0.6"/>
            <circle cx="10" cy="2" r="1" fill={strokeColor} opacity="0.8"/>
            <circle cx="14" cy="2" r="1" fill={strokeColor} opacity="0.6"/>
            <circle cx="18" cy="2" r="1" fill={strokeColor} opacity="0.4"/>
          </pattern>
        )}
      </defs>

      {/* 메인 엣지 */}
      <BaseEdge
        id={id}
        path={edgePath}
        style={finalStyle}
        markerEnd={`url(#arrow-${relationshipType}-${id})`}
      />

      {/* 번들링 표시 오버레이 */}
      {bundledEdges.length > 1 && (
        <BaseEdge
          id={`${id}-bundle-overlay`}
          path={edgePath}
          style={{
            stroke: `url(#bundle-pattern-${id})`,
            strokeWidth: finalStyle.strokeWidth + 2,
            opacity: 0.3,
            strokeDasharray: 'none',
          }}
        />
      )}

      {/* 선택 시 하이라이트 */}
      {selected && (
        <BaseEdge
          id={`${id}-highlight`}
          path={edgePath}
          style={{
            ...finalStyle,
            strokeWidth: finalStyle.strokeWidth + 3,
            opacity: 0.4,
            filter: `url(#glow-${id})`,
          }}
          markerEnd={`url(#arrow-${relationshipType}-${id})`}
        />
      )}

      {/* 번들 라벨 */}
      {shouldShowBundleLabel && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
              pointerEvents: 'all',
              zIndex: 1000,
            }}
          >
            <div className="bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm rounded-full px-2 py-1 text-xs font-medium border border-slate-200 dark:border-slate-600 shadow-lg">
              <span 
                className="text-slate-700 dark:text-slate-300"
                style={{ color: projectColor || strokeColor }}
              >
                {bundledEdges.length}
              </span>
            </div>
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}

/**
 * 허브-스포크 엣지 (프로젝트 ↔ 컨텍스트)
 */
export function HubSpokeEdge(props: EdgeProps<CustomEdgeData>) {
  return (
    <CustomEdge 
      {...props} 
      data={{ 
        ...props.data, 
        edgeType: 'hub-spoke',
        pathType: 'smoothstep',
        relationship: { 
          type: 'project_membership',
          weight: 0.8,
          reasons: ['Project Membership']
        }
      }} 
    />
  );
}

/**
 * 번들된 엣지
 */
export function BundledEdge(props: EdgeProps<CustomEdgeData>) {
  return (
    <CustomEdge 
      {...props} 
      data={{ 
        ...props.data, 
        edgeType: 'bundled',
        pathType: 'smooth',
      }} 
    />
  );
}

/**
 * 강한 연결 엣지
 */
export function StrongConnectionEdge(props: EdgeProps<CustomEdgeData>) {
  return (
    <CustomEdge 
      {...props} 
      data={{ 
        ...props.data, 
        relationship: { 
          type: 'document_shared',
          weight: 0.9,
          reasons: ['Strong Connection']
        },
        pathType: 'smooth'
      }} 
    />
  );
}

/**
 * 약한 연결 엣지
 */
export function WeakConnectionEdge(props: EdgeProps<CustomEdgeData>) {
  return (
    <CustomEdge 
      {...props} 
      data={{ 
        ...props.data, 
        relationship: { 
          type: 'type_related',
          weight: 0.3,
          reasons: ['Weak Connection']
        },
        pathType: 'smooth'
      }} 
    />
  );
}

/**
 * 시간 기반 엣지
 */
export function TemporalEdge(props: EdgeProps<CustomEdgeData>) {
  return (
    <CustomEdge 
      {...props} 
      data={{ 
        ...props.data, 
        relationship: { 
          type: 'temporal',
          weight: 0.6,
          reasons: ['Time-based Relationship']
        },
        pathType: 'smooth'
      }} 
    />
  );
}

/**
 * 엣지 번들링 유틸리티
 */
export class EdgeBundler {
  /**
   * 동일한 타겟을 향하는 엣지들을 번들링
   */
  static bundleEdgesByTarget(edges: any[]): any[] {
    const bundleMap = new Map<string, any[]>();
    const bundledEdges: any[] = [];

    // 타겟별로 엣지 그룹화
    edges.forEach(edge => {
      const key = `${edge.source}-${edge.target}`;
      if (!bundleMap.has(key)) {
        bundleMap.set(key, []);
      }
      bundleMap.get(key)!.push(edge);
    });

    // 번들링 처리
    bundleMap.forEach((edgeGroup) => {
      if (edgeGroup.length === 1) {
        // 단일 엣지는 그대로 추가
        bundledEdges.push(edgeGroup[0]);
      } else {
        // 다중 엣지는 번들링
        edgeGroup.forEach((edge, index) => {
          const bundleOffset = calculateBundleOffset(index, edgeGroup.length);
          bundledEdges.push({
            ...edge,
            id: `${edge.id}-bundled-${index}`,
            data: {
              ...edge.data,
              edgeType: 'bundled',
              bundledEdges: edgeGroup.map(e => e.id),
              isMainBundle: index === 0, // 첫 번째 엣지만 라벨 표시
              bundleOffset,
            },
          });
        });
      }
    });

    return bundledEdges;
  }

  /**
   * 프로젝트 기반 엣지 번들링
   */
  static bundleEdgesByProject(edges: any[]): any[] {
    const projectEdges = new Map<string, any[]>();
    const contextEdges: any[] = [];

    // 프로젝트별로 엣지 분류
    edges.forEach(edge => {
      const isProjectEdge = edge.source.startsWith('project-') || edge.target.startsWith('project-');
      
      if (isProjectEdge) {
        const projectId = edge.source.startsWith('project-') ? edge.source : edge.target;
        if (!projectEdges.has(projectId)) {
          projectEdges.set(projectId, []);
        }
        projectEdges.get(projectId)!.push(edge);
      } else {
        contextEdges.push(edge);
      }
    });

    const result: any[] = [];

    // 프로젝트 엣지 번들링
    projectEdges.forEach((edgeGroup) => {
      if (edgeGroup.length <= 3) {
        // 적은 수의 엣지는 개별 표시
        result.push(...edgeGroup);
      } else {
        // 많은 엣지는 번들링
        result.push(...this.bundleEdgesByTarget(edgeGroup));
      }
    });

    // 컨텍스트 간 엣지는 별도 처리
    result.push(...this.bundleEdgesByTarget(contextEdges));

    return result;
  }
}

/**
 * SVG 마커 정의를 위한 컴포넌트 - 확장된 마커
 */
export function EdgeMarkerDefinitions() {
  return (
    <svg style={{ position: 'absolute', top: 0, left: 0, width: 0, height: 0 }}>
      <defs>
        {/* 기본 화살표 마커들 */}
        <marker
          id="arrow-blue"
          markerWidth="12"
          markerHeight="12"
          refX="10"
          refY="4"
          orient="auto"
          markerUnits="strokeWidth"
        >
          <path d="M0,0 L0,8 L12,4 z" fill="#3b82f6" />
        </marker>
        
        <marker
          id="arrow-purple"
          markerWidth="12"
          markerHeight="12"
          refX="10"
          refY="4"
          orient="auto"
          markerUnits="strokeWidth"
        >
          <path d="M0,0 L0,8 L12,4 z" fill="#8b5cf6" />
        </marker>
        
        <marker
          id="arrow-amber"
          markerWidth="12"
          markerHeight="12"
          refX="10"
          refY="4"
          orient="auto"
          markerUnits="strokeWidth"
        >
          <path d="M0,0 L0,8 L12,4 z" fill="#f59e0b" />
        </marker>
        
        <marker
          id="arrow-emerald"
          markerWidth="12"
          markerHeight="12"
          refX="10"
          refY="4"
          orient="auto"
          markerUnits="strokeWidth"
        >
          <path d="M0,0 L0,8 L12,4 z" fill="#059669" />
        </marker>
        
        <marker
          id="arrow-gray"
          markerWidth="12"
          markerHeight="12"
          refX="10"
          refY="4"
          orient="auto"
          markerUnits="strokeWidth"
        >
          <path d="M0,0 L0,8 L12,4 z" fill="#6b7280" />
        </marker>

        {/* 번들링용 특수 마커 */}
        <marker
          id="arrow-bundle"
          markerWidth="15"
          markerHeight="15"
          refX="12"
          refY="5"
          orient="auto"
          markerUnits="strokeWidth"
        >
          <path d="M0,0 L0,10 L15,5 z" fill="#3b82f6" opacity="0.8" />
          <circle cx="8" cy="5" r="2" fill="#ffffff" />
          <text x="8" y="6" textAnchor="middle" fontSize="6" fill="#3b82f6">∞</text>
        </marker>
      </defs>
    </svg>
  );
}