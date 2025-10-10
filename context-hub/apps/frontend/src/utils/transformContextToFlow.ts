import { Node, Edge } from 'reactflow';
import { Context } from '../lib/api';
import { ContextItem } from '../types';

// 그래프 변환 결과 캐시
interface TransformCache {
  key: string;
  result: FlowTransformResult;
  timestamp: number;
}

const transformCache = new Map<string, TransformCache>();
const CACHE_DURATION = 30000; // 30초 캐시

function generateCacheKey(
  contexts: (Context | ContextItem)[],
  projects: any[],
  selectedProjectIds: string[]
): string {
  const contextIds = contexts
    .map(c => c.id)
    .sort()
    .join(',');
  const projectIds = projects
    .map(p => p.id)
    .sort()
    .join(',');
  const selectedIds = selectedProjectIds.sort().join(',');
  return `${contextIds}:${projectIds}:${selectedIds}`;
}

function getCachedResult(cacheKey: string): FlowTransformResult | null {
  const cached = transformCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
    return cached.result;
  }
  if (cached) {
    transformCache.delete(cacheKey);
  }
  return null;
}

function setCachedResult(cacheKey: string, result: FlowTransformResult): void {
  transformCache.set(cacheKey, {
    key: cacheKey,
    result,
    timestamp: Date.now(),
  });

  // 캐시 크기 제한 (최대 10개)
  if (transformCache.size > 10) {
    const oldestKey = Array.from(transformCache.keys())[0];
    transformCache.delete(oldestKey);
  }
}

// Global circular layout (Obsidian/brain-like) constraints
const GLOBAL_CENTER_X = 500;
const GLOBAL_CENTER_Y = 350;
const GLOBAL_MAX_RADIUS = 800; // 전체 그래프 크기 확대

function clampToCircle(x: number, y: number): { x: number; y: number } {
  const dx = x - GLOBAL_CENTER_X;
  const dy = y - GLOBAL_CENTER_Y;
  const dist = Math.hypot(dx, dy);
  if (dist <= GLOBAL_MAX_RADIUS) return { x, y };
  const scale = GLOBAL_MAX_RADIUS / (dist || 1);
  return {
    x: GLOBAL_CENTER_X + dx * scale,
    y: GLOBAL_CENTER_Y + dy * scale,
  };
}

// Collision-avoidance helpers
type Placed = { x: number; y: number; radius: number };

function isNonColliding(
  x: number,
  y: number,
  placed: Placed[],
  minDist: number
) {
  return placed.every(p => Math.hypot(x - p.x, y - p.y) >= p.radius + minDist);
}

function findNonOverlappingPositionAround(
  centerX: number,
  centerY: number,
  baseRadius: number,
  minDist: number,
  placed: Placed[],
  options?: { layers?: number; nodesPerLayer?: number; jitter?: number }
): { x: number; y: number } {
  const layers = options?.layers ?? 4;
  const nodesPerLayer = options?.nodesPerLayer ?? 10;
  const jitter = options?.jitter ?? 0.2;

  for (let layer = 0; layer < layers; layer++) {
    const radius = baseRadius + layer * (minDist + 10);
    for (let i = 0; i < nodesPerLayer; i++) {
      const angle = (2 * Math.PI * i) / nodesPerLayer + layer * 0.2;
      const jr = 1 + (Math.random() * 2 - 1) * jitter;
      let x = centerX + Math.cos(angle) * radius * jr;
      let y = centerY + Math.sin(angle) * radius * jr;
      const clamped = clampToCircle(x, y);
      x = clamped.x;
      y = clamped.y;
      if (isNonColliding(x, y, placed, minDist)) {
        return { x, y };
      }
    }
  }

  // Fallback spiral search
  const maxAttempts = 60;
  for (let k = 0; k < maxAttempts; k++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = baseRadius + layers * (minDist + 10) + k * 6;
    let x = centerX + Math.cos(angle) * radius;
    let y = centerY + Math.sin(angle) * radius;
    const clamped = clampToCircle(x, y);
    x = clamped.x;
    y = clamped.y;
    if (isNonColliding(x, y, placed, minDist)) {
      return { x, y };
    }
  }
  const angle = Math.random() * Math.PI * 2;
  const x = centerX + Math.cos(angle) * (baseRadius + layers * (minDist + 10));
  const y = centerY + Math.sin(angle) * (baseRadius + layers * (minDist + 10));
  return clampToCircle(x, y);
}

export interface FlowTransformResult {
  nodes: Node[];
  edges: Edge[];
  stats: {
    nodeCount: number;
    edgeCount: number;
    clusters: number;
    averageConnections: number;
  };
}

export interface RelationshipWeight {
  weight: number;
  reasons: string[];
  type: 'document_shared' | 'type_related' | 'temporal' | 'metadata';
}

/**
 * 컨텍스트 간 관계의 강도를 계산합니다. (개선된 버전)
 */
export const calculateRelationshipWeight = (
  contextA: Context | ContextItem,
  contextB: Context | ContextItem
): RelationshipWeight => {
  let weight = 0;
  const reasons: string[] = [];
  let primaryType: RelationshipWeight['type'] = 'type_related';

  // 프로젝트 ID 추출 (Context와 ContextItem 모두 고려)
  const projectIdA =
    'projectId' in contextA
      ? contextA.projectId
      : (contextA.metadata as any)?.projectId;
  const projectIdB =
    'projectId' in contextB
      ? contextB.projectId
      : (contextB.metadata as any)?.projectId;

  // 1. 같은 프로젝트 내 관계 (기본 가중치 부여)
  if (projectIdA && projectIdB && projectIdA === projectIdB) {
    weight += 0.3;
    reasons.push(`same project (${projectIdA})`);
  }

  // 2. 공통 문서 기반 관계 (가장 강한 관계) - Context 타입에만 있음
  if ('document_ids' in contextA && 'document_ids' in contextB) {
    const sharedDocuments =
      contextA.document_ids?.filter(docId =>
        contextB.document_ids?.includes(docId)
      ) || [];

    if (sharedDocuments.length > 0) {
      const sharedWeight = Math.min(sharedDocuments.length * 0.4, 1.0);
      weight += sharedWeight;
      reasons.push(`${sharedDocuments.length} shared documents`);
      primaryType = 'document_shared';
    }
  }

  // 3. 컨텍스트 타입 기반 관계 (더 세밀한 관계 정의)
  const typeRelations: Record<string, { types: string[]; weight: number }> = {
    api: { types: ['guide', 'schema', 'document'], weight: 0.3 },
    guide: { types: ['api', 'document', 'schema'], weight: 0.25 },
    schema: { types: ['api', 'document', 'guide'], weight: 0.3 },
    document: { types: ['guide', 'schema', 'api'], weight: 0.2 },
    backend: { types: ['api', 'schema'], weight: 0.35 },
    frontend: { types: ['guide', 'document'], weight: 0.25 },
  };

  // 컨텍스트 타입 추출
  const typeA =
    'context_type' in contextA
      ? contextA.context_type
      : contextA.tags?.[0] || 'document';
  const typeB =
    'context_type' in contextB
      ? contextB.context_type
      : contextB.tags?.[0] || 'document';

  const relationInfo = typeRelations[typeA];
  if (relationInfo && relationInfo.types.includes(typeB)) {
    weight += relationInfo.weight;
    reasons.push(`${typeA} ↔ ${typeB} type relationship`);
  }

  // 4. 메타데이터 기반 관계 (태그, 팀, 버전 등)
  // 태그 추출 (ContextItem은 직접 tags 필드가 있고, Context는 metadata에 있음)
  const tagsA =
    'tags' in contextA ? contextA.tags || [] : contextA.metadata?.tags || [];
  const tagsB =
    'tags' in contextB ? contextB.tags || [] : contextB.metadata?.tags || [];
  const commonTags = tagsA.filter((tag: string) => tagsB.includes(tag));

  if (commonTags.length > 0) {
    weight += Math.min(commonTags.length * 0.15, 0.5);
    reasons.push(`${commonTags.length} common tags: ${commonTags.join(', ')}`);
    if (primaryType === 'type_related') primaryType = 'metadata';
  }

  // 팀 추출
  const teamA = 'team' in contextA ? contextA.team : contextA.metadata?.team;
  const teamB = 'team' in contextB ? contextB.team : contextB.metadata?.team;

  if (teamA && teamA === teamB) {
    weight += 0.2;
    reasons.push(`same team: ${teamA}`);
    if (primaryType === 'type_related') primaryType = 'metadata';
  }

  // 버전 그룹 (Context 타입에만 있음)
  if ('metadata' in contextA && 'metadata' in contextB) {
    const metadataA = contextA.metadata;
    const metadataB = contextB.metadata;

    if (
      metadataA?.version_group &&
      metadataB?.version_group &&
      metadataA.version_group === metadataB.version_group
    ) {
      weight += 0.15;
      reasons.push(`same version group`);
      if (primaryType === 'type_related') primaryType = 'metadata';
    }
  }

  // 5. 시간적 근접성 (시간 범위 확대 및 가중치 조정)
  const updatedAtA =
    'updatedAt' in contextA ? contextA.updatedAt : contextA.updated_at;
  const updatedAtB =
    'updatedAt' in contextB ? contextB.updatedAt : contextB.updated_at;
  const timeA = new Date(updatedAtA).getTime();
  const timeB = new Date(updatedAtB).getTime();
  const timeDiff = Math.abs(timeA - timeB);
  const daysDiff = timeDiff / (1000 * 60 * 60 * 24);

  if (daysDiff <= 14) {
    // 2주로 확대
    const temporalWeight = Math.max(0.15 - daysDiff * 0.005, 0);
    weight += temporalWeight;
    reasons.push(`updated within ${Math.ceil(daysDiff)} days`);
    if (primaryType === 'type_related') primaryType = 'temporal';
  }

  // 6. 이름/제목 유사도 (새로운 관계)
  const titleA = (
    'title' in contextA ? contextA.title : contextA.name
  ).toLowerCase();
  const titleB = (
    'title' in contextB ? contextB.title : contextB.name
  ).toLowerCase();
  const commonWords = titleA
    .split(' ')
    .filter(word => word.length > 2 && titleB.includes(word));

  if (commonWords.length > 0) {
    weight += commonWords.length * 0.1;
    reasons.push(`${commonWords.length} common words in title`);
  }

  return {
    weight: Math.min(weight, 1.0), // 최대 1.0으로 제한
    reasons,
    type: primaryType,
  };
};

/**
 * 프로젝트 중심의 최적 레이아웃을 계산하는 알고리즘
 */
export const calculateProjectCentricLayout = (
  projects: any[],
  contexts: (Context | ContextItem)[],
  relationships: Map<string, RelationshipWeight>,
  selectedProjectIds: string[] = []
): Map<string, { x: number; y: number }> => {
  const positions = new Map<string, { x: number; y: number }>();
  const centerX = 400;
  const centerY = 300;

  if (process.env.NODE_ENV === 'development') {
    console.log('calculateProjectCentricLayout called with:', {
      projects: projects.length,
      contexts: contexts.length,
      selectedProjectIds,
      relationships: relationships.size,
    });
  }

  if (contexts.length === 0) return positions;

  // 컨텍스트를 프로젝트별로 그룹화
  const contextsByProject = new Map<string, (Context | ContextItem)[]>();
  contexts.forEach(context => {
    const projectId =
      'projectId' in context
        ? context.projectId
        : (context.metadata as any)?.projectId || 'unknown';
    if (!contextsByProject.has(projectId)) {
      contextsByProject.set(projectId, []);
    }
    contextsByProject.get(projectId)!.push(context);
  });

  const projectIds = Array.from(contextsByProject.keys());
  const visibleProjectIds =
    selectedProjectIds.length > 0 ? selectedProjectIds : projectIds;

  if (process.env.NODE_ENV === 'development') {
    console.log('Final grouping results:', {
      contextsByProject: Object.fromEntries(contextsByProject),
      unassignedContexts: contexts
        .filter(c => !('metadata' in c ? c.metadata?.projectId : c.projectId))
        .map(c => ({
          id: c.id,
          title: 'title' in c ? c.title : c.name,
        })),
      visibleProjectIds: projects.map(p => ({ id: p.id, name: p.name })),
    });
  }

  if (process.env.NODE_ENV === 'development') {
    console.log('Visible projects:', visibleProjectIds);
  }

  if (visibleProjectIds.length === 0) {
    // 프로젝트가 없는 경우 기본 원형 레이아웃 사용
    if (process.env.NODE_ENV === 'development') {
      console.log('Using circular layout (no visible projects)');
    }
    return calculateCircularLayout(contexts, relationships);
  }

  // 프로젝트가 1개인 경우: 중심에 프로젝트, 주변에 컨텍스트들을 원형으로 배치
  if (visibleProjectIds.length === 1) {
    const projectId = visibleProjectIds[0]; // used to choose layout only
    const projectContexts = contextsByProject.get(projectId) || [];

    console.log(
      `Using single project layout for ${projectId} with ${projectContexts.length} contexts`
    );
    return calculateSingleProjectLayout(
      projectId,
      projectContexts,
      centerX,
      centerY
    );
  }

  // 여러 프로젝트인 경우: 각 프로젝트를 클러스터로 배치
  console.log(
    `Using multi-project layout for ${visibleProjectIds.length} projects`
  );
  return calculateMultiProjectLayout(
    visibleProjectIds,
    contextsByProject,
    relationships,
    centerX,
    centerY
  );
};

/**
 * 단일 프로젝트 레이아웃: 중심에 가장 연결이 많은 컨텍스트, 주변에 원형 배치
 */
const calculateSingleProjectLayout = (
  _projectId: string,
  contexts: (Context | ContextItem)[],
  centerX: number,
  centerY: number
): Map<string, { x: number; y: number }> => {
  const positions = new Map<string, { x: number; y: number }>();

  if (contexts.length === 0) return positions;

  // 관계 분석으로 중심 노드 결정
  const connectionCounts = new Map<string, number>();
  contexts.forEach(context => connectionCounts.set(context.id, 0));

  // 각 컨텍스트의 연결 수 계산
  for (let i = 0; i < contexts.length; i++) {
    for (let j = i + 1; j < contexts.length; j++) {
      const relationship = calculateRelationshipWeight(
        contexts[i],
        contexts[j]
      );
      if (relationship.weight > 0.1) {
        // 임계값 낮춤
        connectionCounts.set(
          contexts[i].id,
          (connectionCounts.get(contexts[i].id) || 0) + 1
        );
        connectionCounts.set(
          contexts[j].id,
          (connectionCounts.get(contexts[j].id) || 0) + 1
        );
      }
    }
  }

  // 가장 연결이 많은 컨텍스트를 중심에 배치
  let centerContext = contexts[0];
  let maxConnections = connectionCounts.get(contexts[0].id) || 0;

  contexts.forEach(context => {
    const connections = connectionCounts.get(context.id) || 0;
    if (connections > maxConnections) {
      centerContext = context;
      maxConnections = connections;
    }
  });

  // 중심 노드 배치
  positions.set(centerContext.id, { x: centerX, y: centerY });

  // 나머지 노드들을 원형으로 균등하게 배치 (겹침 최소화)
  const remainingContexts = contexts.filter(c => c.id !== centerContext.id);
  const baseRadius = 250; // 기본 반지름 대폭 증가
  const nodeSpacing = 150; // 노드 간 최소 간격 증가

  remainingContexts.forEach((context, index) => {
    // 동심원 배치: 노드 수에 따라 반지름 조정
    const layer = Math.floor(index / 8); // 8개씩 한 원에 배치
    const radius = baseRadius + layer * nodeSpacing;
    const nodesInLayer = Math.min(8, remainingContexts.length - layer * 8);
    const angleStep = (2 * Math.PI) / nodesInLayer;
    const layerIndex = index % 8;

    const angle = angleStep * layerIndex + layer * 0.2; // 레이어별 약간의 회전
    const x = centerX + Math.cos(angle) * radius;
    const y = centerY + Math.sin(angle) * radius;
    positions.set(context.id, { x, y });
  });

  return positions;
};

/**
 * 다중 프로젝트 레이아웃: 각 프로젝트를 클러스터로 배치
 */
const calculateMultiProjectLayout = (
  projectIds: string[],
  contextsByProject: Map<string, (Context | ContextItem)[]>,
  _relationships: Map<string, RelationshipWeight>,
  centerX: number,
  centerY: number
): Map<string, { x: number; y: number }> => {
  const positions = new Map<string, { x: number; y: number }>();
  const clusterRadius = 300; // 클러스터 간 거리 증가
  // const nodeRadius = 80; // not used after collision-avoidance, kept as reference

  projectIds.forEach((projectId, projectIndex) => {
    const projectContexts = contextsByProject.get(projectId) || [];
    if (projectContexts.length === 0) return;

    // 프로젝트 클러스터의 중심 위치 계산
    const projectAngle = (2 * Math.PI * projectIndex) / projectIds.length;
    const projectCenterX = centerX + Math.cos(projectAngle) * clusterRadius;
    const projectCenterY = centerY + Math.sin(projectAngle) * clusterRadius;

    // 프로젝트 내 컨텍스트들을 충돌 회피 배치
    const placed: Placed[] = [
      { x: projectCenterX, y: projectCenterY, radius: 110 },
    ];
    projectContexts.forEach(context => {
      if (projectContexts.length === 1) {
        positions.set(context.id, { x: projectCenterX, y: projectCenterY });
      } else {
        const pos = findNonOverlappingPositionAround(
          projectCenterX,
          projectCenterY,
          120, // 기본 반지름 증가
          100, // 최소 간격 증가
          placed,
          { layers: 4, nodesPerLayer: 10, jitter: 0.3 } // 레이어와 노드 수 증가
        );
        placed.push({ x: pos.x, y: pos.y, radius: 80 }); // 충돌 반경 증가
        positions.set(context.id, { x: pos.x, y: pos.y });
      }
    });
  });

  return positions;
};

/**
 * 기본 원형 레이아웃 (fallback)
 */
const calculateCircularLayout = (
  contexts: (Context | ContextItem)[],
  _relationships: Map<string, RelationshipWeight>
): Map<string, { x: number; y: number }> => {
  const positions = new Map<string, { x: number; y: number }>();
  const centerX = 400;
  const centerY = 300;
  const baseRadius = Math.max(220, Math.min(450, contexts.length * 35)); // 기본 반지름 및 노드당 공간 증가
  const placed: Placed[] = [];
  const minSpacing = 120; // 최소 간격 대폭 증가

  // compute deterministic positions list then map to contexts order
  const generated: { x: number; y: number }[] = [];
  for (let i = 0; i < contexts.length; i++) {
    const pos = findNonOverlappingPositionAround(
      centerX,
      centerY,
      baseRadius,
      minSpacing,
      placed,
      {
        layers: 6, // 레이어 수 증가
        nodesPerLayer: Math.min(12, 4 + Math.ceil(contexts.length / 4)), // 레이어당 노드 수 줄여서 더 넓게 배치
      }
    );
    placed.push({ x: pos.x, y: pos.y, radius: 80 }); // 충돌 반경 증가
    generated.push(pos);
  }

  contexts.forEach((context, idx) => {
    const p = generated[idx];
    positions.set(context.id, { x: p.x, y: p.y });
  });

  return positions;
};

/**
 * 컨텍스트 타입에 따른 노드 색상 반환
 */
export const getNodeColorByType = (
  contextType: string
): { bg: string; border: string; text: string } => {
  const colorMap: Record<string, { bg: string; border: string; text: string }> =
    {
      document: { bg: '#1e293b', border: '#475569', text: '#f1f5f9' },
      api: { bg: '#1e1b4b', border: '#4338ca', text: '#e0e7ff' },
      guide: { bg: '#4c1d95', border: '#7c3aed', text: '#ede9fe' },
      schema: { bg: '#92400e', border: '#d97706', text: '#fef3c7' },
      default: { bg: '#374151', border: '#6b7280', text: '#f9fafb' },
    };

  return colorMap[contextType] || colorMap.default;
};

/**
 * 프로젝트 및 컨텍스트를 허브-스포크 구조의 노드로 변환
 */
export const transformToHubSpokeNodes = (
  contexts: (Context | ContextItem)[],
  projects: any[] = [],
  selectedProjectIds: string[] = []
): Node[] => {
  console.log('Creating hub-spoke structure with:', {
    contexts: contexts.length,
    projects: projects.length,
    selectedProjectIds,
    firstContext: contexts[0], // 첫 번째 컨텍스트 구조 확인
  });

  const nodes: Node[] = [];
  const centerX = GLOBAL_CENTER_X;
  const centerY = GLOBAL_CENTER_Y;

  // 컨텍스트를 프로젝트별로 그룹화 (프로젝트 미지정된 것들도 포함)
  const contextsByProject = new Map<string, (Context | ContextItem)[]>();
  const unassignedContexts: (Context | ContextItem)[] = [];

  contexts.forEach(context => {
    const projectId =
      'projectId' in context
        ? context.projectId
        : (context.metadata as any)?.projectId;

    console.log('Processing context:', {
      contextId: context.id,
      contextTitle: 'title' in context ? context.title : context.name,
      extractedProjectId: projectId,
      contextObject: context,
    });

    // 프로젝트 ID가 'none'이거나 없는 경우 미지정으로 처리
    if (
      !projectId ||
      projectId === 'none' ||
      projectId === 'unknown' ||
      projectId === 'default' ||
      projectId === null ||
      projectId === undefined ||
      projectId === ''
    ) {
      console.log('Adding to unassigned:', context.id, 'projectId:', projectId);
      unassignedContexts.push(context);
    } else {
      console.log('Adding to project:', projectId, context.id);
      if (!contextsByProject.has(projectId)) {
        contextsByProject.set(projectId, []);
      }
      contextsByProject.get(projectId)!.push(context);
    }
  });

  // 표시할 프로젝트 필터링 ('none' 프로젝트 제외)
  const visibleProjectIds =
    selectedProjectIds.length > 0
      ? projects.filter(
          p => selectedProjectIds.includes(p.id) && p.id !== 'none'
        )
      : projects.filter(p => p.id !== 'none');

  if (visibleProjectIds.length === 0 && unassignedContexts.length === 0) {
    return contexts.map((context, index) => ({
      id: context.id,
      type: 'customNode',
      position: {
        x: centerX + ((index % 3) - 1) * 200,
        y: centerY + Math.floor(index / 3) * 150,
      },
      data: {
        label: 'title' in context ? context.title : context.name,
        contextType:
          'context_type' in context
            ? context.context_type
            : context.tags?.[0] || 'document',
        description:
          'content' in context ? context.content : context.description,
        isActive: 'is_active' in context ? context.is_active : true,
        version: context.version || '1.0.0',
        updatedAt:
          'updatedAt' in context ? context.updatedAt : context.updated_at,
        context: context,
        size: 'medium',
        projectColor: '#64748b', // fallback 색상
      },
    }));
  }

  // 모든 visible 프로젝트를 표시 (컨텍스트가 없는 프로젝트도 포함)
  const projectsToShow = visibleProjectIds;
  const projectsWithContexts = visibleProjectIds.filter(project => {
    const projectContexts = contextsByProject.get(project.id) || [];
    return projectContexts.length > 0;
  });
  const projectsWithoutContexts = visibleProjectIds.filter(project => {
    const projectContexts = contextsByProject.get(project.id) || [];
    return projectContexts.length === 0;
  });

  // 모든 프로젝트 허브 노드들을 원형(뇌 구조/옵시디언 스타일)으로 배치
  projectsToShow.forEach((project, projectIndex) => {
    const projectContexts = contextsByProject.get(project.id) || [];

    // 원형 레이아웃: 프로젝트 수에 관계없이 항상 원형으로 배치 (뇌 구조/옵시디언 스타일)
    let projectX: number;
    let projectY: number;
    const angle =
      (2 * Math.PI * projectIndex) / Math.max(1, projectsToShow.length);
    const projectRingRadius = Math.max(
      350,
      Math.min(600, projectsToShow.length * 80)
    ); // 프로젝트 허브 간 거리 대폭 증가
    const radiusVariation = 1 + Math.sin(angle * 3) * 0.15; // ±15% 변화
    const finalRadius =
      projectsToShow.length === 1 ? 0 : projectRingRadius * radiusVariation;
    projectX = centerX + Math.cos(angle) * finalRadius;
    projectY = centerY + Math.sin(angle) * finalRadius;
    // 전체 원형 경계로 클램프
    ({ x: projectX, y: projectY } = clampToCircle(projectX, projectY));

    // 프로젝트별 색상 계산
    const getProjectColor = (projectId: string): string => {
      if (projectId === 'none') return '#64748b';
      let hash = 0;
      for (let i = 0; i < projectId.length; i++) {
        hash = projectId.charCodeAt(i) + ((hash << 5) - hash);
      }
      const hue = (Math.abs(hash) * 137.508) % 360;
      const saturation = 65;
      const lightness = 50;
      return `hsl(${hue}deg ${saturation}% ${lightness}%)`;
    };

    const projectColor = getProjectColor(project.id);

    // 프로젝트 허브 노드 추가
    nodes.push({
      id: `project-${project.id}`,
      type: 'projectNode',
      position: { x: projectX, y: projectY },
      data: {
        label: project.name,
        description: project.description,
        team: project.team,
        contextCount: projectContexts.length,
        updatedAt: project.updatedAt,
        projectId: project.id,
        projectColor: projectColor, // 프로젝트 색상 추가
      },
    });

    // 프로젝트 주변에 컨텍스트 노드들을 더 넓게 배치 (겹침 완전 방지)
    const contextBaseRadius = 200; // 기본 반지름 대폭 증가
    const nodeSpacing = 120; // 노드 간 간격 증가
    const placed: Placed[] = [
      { x: projectX, y: projectY, radius: 100 }, // 프로젝트 노드 충돌 영역
    ];

    projectContexts.forEach((context, contextIndex) => {
      // 충돌 방지 배치로 완전히 겹침 제거
      const position = findNonOverlappingPositionAround(
        projectX,
        projectY,
        contextBaseRadius,
        nodeSpacing,
        placed,
        {
          layers: 5, // 더 많은 레이어
          nodesPerLayer: Math.max(8, Math.ceil(projectContexts.length / 3)),
          jitter: 0.3, // 자연스러운 배치를 위한 변동
        }
      );

      placed.push({ x: position.x, y: position.y, radius: 70 }); // 배치된 노드 기록

      const contextX = position.x;
      const contextY = position.y;

      // 프로젝트 정보 포함한 컨텍스트 노드 추가
      nodes.push({
        id: context.id,
        type: 'customNode',
        position: { x: contextX, y: contextY },
        data: {
          label: 'title' in context ? context.title : context.name,
          contextType:
            'context_type' in context
              ? context.context_type
              : context.tags?.[0] || 'document',
          description:
            'content' in context ? context.content : context.description,
          isActive: 'is_active' in context ? context.is_active : true,
          version: context.version || '1.0.0',
          updatedAt:
            'updatedAt' in context ? context.updatedAt : context.updated_at,
          context: context,
          size: 'medium',
          projectId: project.id,
          projectName: project.name,
          projectColor: projectColor, // 프로젝트 색상 추가
        },
      });
    });
  });

  // 프로젝트에 미지정된 독립 컨텍스트들 추가 (개선된 겹침 방지 배치)
  if (unassignedContexts.length > 0) {
    const placedPositions: Array<{ x: number; y: number; radius: number }> = [];
    const nodeRadius = 80; // 각 노드의 충돌 반경 증가
    const outerRadius = Math.min(GLOBAL_MAX_RADIUS - 40, 760); // 외곽 영역 확대
    const innerRadius = 500; // 내부 영역도 확대하여 더 넓은 배치

    // 기존 프로젝트 노드들의 위치도 충돌 체크에 포함
    nodes
      .filter(node => node.id.startsWith('project-'))
      .forEach(projectNode => {
        placedPositions.push({
          x: projectNode.position.x,
          y: projectNode.position.y,
          radius: 180, // 프로젝트 노드 충돌 반경 더 증가
        });
      });

    // 프로젝트에 연결된 컨텍스트 노드들도 충돌 체크에 포함
    nodes
      .filter(
        node => !node.id.startsWith('project-') && !node.data.isUnassigned
      )
      .forEach(contextNode => {
        placedPositions.push({
          x: contextNode.position.x,
          y: contextNode.position.y,
          radius: nodeRadius + 20, // 컨텍스트 노드 충돌 반경도 증가
        });
      });

    // 충돌 체크 + 원형 경계 보장
    const isPositionValid = (x: number, y: number) => {
      const { x: cx, y: cy } = clampToCircle(x, y);
      if (cx !== x || cy !== y) return false;
      return placedPositions.every(placed => {
        const d = Math.hypot(x - placed.x, y - placed.y);
        return d >= nodeRadius + placed.radius;
      });
    };

    // 컨텍스트별 배치
    unassignedContexts.forEach((context, index) => {
      let position: { x: number; y: number } | null = null;
      const maxAttempts = 40;
      for (let attempt = 0; attempt < maxAttempts; attempt++) {
        const angle = Math.random() * Math.PI * 2;
        const radius =
          innerRadius + Math.random() * (outerRadius - innerRadius);
        const x = centerX + Math.cos(angle) * radius;
        const y = centerY + Math.sin(angle) * radius;
        if (isPositionValid(x, y)) {
          position = { x, y };
          break;
        }
      }
      if (!position) {
        const angle =
          (index / Math.max(1, unassignedContexts.length)) * Math.PI * 2;
        const x = centerX + Math.cos(angle) * outerRadius;
        const y = centerY + Math.sin(angle) * outerRadius;
        position = clampToCircle(x, y);
      }

      // 배치된 위치를 기록
      placedPositions.push({
        x: position.x,
        y: position.y,
        radius: nodeRadius,
      });

      nodes.push({
        id: context.id,
        type: 'customNode',
        position: { x: position.x, y: position.y },
        data: {
          label: 'title' in context ? context.title : context.name,
          contextType:
            'context_type' in context
              ? context.context_type
              : context.tags?.[0] || 'document',
          description:
            'content' in context ? context.content : context.description,
          isActive: 'is_active' in context ? context.is_active : true,
          version: context.version || '1.0.0',
          updatedAt:
            'updatedAt' in context ? context.updatedAt : context.updated_at,
          context: context,
          size: 'small', // 미지정 노드는 작게 표시
          projectId: null,
          projectName: 'Unassigned',
          projectColor: '#64748b', // 'none' 프로젝트와 동일한 회색
          isUnassigned: true,
          compactMode: true, // 컴팩트 모드 활성화
        },
      });
    });
  }

  return nodes;
};

/**
 * 허브-스포크 구조를 위한 엣지 생성 (프로젝트 허브 → 컨텍스트만 연결)
 */
export const transformToHubSpokeEdges = (
  contexts: (Context | ContextItem)[],
  projects: any[] = [],
  selectedProjectIds: string[] = []
): Edge[] => {
  const edges: Edge[] = [];

  // 컨텍스트를 프로젝트별로 그룹화 (미지정 컨텍스트 제외)
  const contextsByProject = new Map<string, (Context | ContextItem)[]>();
  contexts.forEach(context => {
    const projectId =
      'projectId' in context
        ? context.projectId
        : (context.metadata as any)?.projectId;

    console.log('Edge creation - processing context:', {
      contextId: context.id,
      extractedProjectId: projectId,
    });

    // 프로젝트 ID가 있고 'none'이 아닌 것만 연결선 생성 대상으로 포함
    if (
      projectId &&
      projectId !== 'none' &&
      projectId !== 'unknown' &&
      projectId !== 'default' &&
      projectId !== null &&
      projectId !== undefined &&
      projectId !== ''
    ) {
      console.log(
        'Adding edge for project:',
        projectId,
        'context:',
        context.id
      );
      if (!contextsByProject.has(projectId)) {
        contextsByProject.set(projectId, []);
      }
      contextsByProject.get(projectId)!.push(context);
    } else {
      console.log(
        'Skipping edge creation for context:',
        context.id,
        'projectId:',
        projectId
      );
    }
  });

  // 표시할 프로젝트 필터링 ('none' 프로젝트 제외)
  const visibleProjectIds =
    selectedProjectIds.length > 0
      ? projects.filter(
          p => selectedProjectIds.includes(p.id) && p.id !== 'none'
        )
      : projects.filter(p => p.id !== 'none');

  // 컨텍스트가 있는 프로젝트만 에지 생성
  const projectsWithContexts = visibleProjectIds.filter(project => {
    const projectContexts = contextsByProject.get(project.id) || [];
    return projectContexts.length > 0;
  });

  // 각 프로젝트에서 허브 → 컨텍스트 연결 생성
  projectsWithContexts.forEach(project => {
    const projectContexts = contextsByProject.get(project.id) || [];

    projectContexts.forEach(context => {
      // 프로젝트 허브에서 각 컨텍스트로의 엣지 생성
      edges.push({
        id: `hub-${project.id}-${context.id}`,
        source: `project-${project.id}`,
        target: context.id,
        type: 'animatedEdge',
        animated: true,
        className: 'edge-flowing connection-highlight',
        style: {
          stroke: '#6366f1',
          strokeWidth: 2,
          // 점선과 빠른 흐르는 애니메이션을 기본 적용하여 연결성 강조
          strokeDasharray: '6, 6',
          // 인라인 스타일로도 애니메이션 적용 (브라우저/스타일 우선순위 호환성)
          animation: 'edge-flow 1.5s linear infinite',
        },
        data: {
          relationship: {
            type: 'project_membership' as const,
            weight: 1.0,
            reasons: [`belongs to project ${project.name}`],
          },
          edgeType: 'hub-spoke',
          sourceType: 'project',
          targetType:
            'context_type' in context
              ? context.context_type
              : context.tags?.[0] || 'document',
          weight: 1.0,
          // 초기 진입 애니메이션 이후에도 계속 흐르도록 유지 플래그
          keepAnimated: true,
        },
      });
    });
  });

  console.log('Final edge creation results:', {
    totalEdges: edges.length,
    edgesByProject: edges.reduce(
      (acc, edge) => {
        const projectId = edge.source.replace('project-', '');
        if (!acc[projectId]) acc[projectId] = [];
        acc[projectId].push(edge.target);
        return acc;
      },
      {} as Record<string, string[]>
    ),
  });

  // 컨텍스트 간 연결은 제거 - 프로젝트-컨텍스트 연결만 유지
  return edges;
};

// (relationship color/dash helpers removed as unused)

/**
 * 그래프 통계 계산
 */
export const calculateFlowStats = (
  result: FlowTransformResult
): FlowTransformResult['stats'] => {
  const { nodes, edges } = result;

  // 클러스터 계산 (연결된 컴포넌트)
  const adjacencyList = new Map<string, Set<string>>();
  nodes.forEach(node => adjacencyList.set(node.id, new Set()));

  edges.forEach(edge => {
    adjacencyList.get(edge.source)?.add(edge.target);
    adjacencyList.get(edge.target)?.add(edge.source);
  });

  const visited = new Set<string>();
  let clusters = 0;

  const dfs = (nodeId: string) => {
    visited.add(nodeId);
    const neighbors = adjacencyList.get(nodeId) || new Set();
    neighbors.forEach(neighborId => {
      if (!visited.has(neighborId)) {
        dfs(neighborId);
      }
    });
  };

  nodes.forEach(node => {
    if (!visited.has(node.id)) {
      clusters++;
      dfs(node.id);
    }
  });

  const averageConnections =
    nodes.length > 0 ? (edges.length * 2) / nodes.length : 0;

  return {
    nodeCount: nodes.length,
    edgeCount: edges.length,
    clusters,
    averageConnections: Math.round(averageConnections * 100) / 100,
  };
};

/**
 * React Flow 스펙 검증
 */
export const validateFlowData = (
  nodes: Node[],
  edges: Edge[]
): { valid: boolean; errors: string[] } => {
  const errors: string[] = [];
  const nodeIds = new Set(nodes.map(n => n.id));

  // 노드 검증
  nodes.forEach((node, index) => {
    if (!node.id) errors.push(`Node at index ${index} missing id`);
    if (!node.position) errors.push(`Node ${node.id} missing position`);
    if (
      node.position &&
      (typeof node.position.x !== 'number' ||
        typeof node.position.y !== 'number')
    ) {
      errors.push(`Node ${node.id} invalid position coordinates`);
    }
  });

  // 엣지 검증
  edges.forEach((edge, index) => {
    if (!edge.id) errors.push(`Edge at index ${index} missing id`);
    if (!edge.source) errors.push(`Edge ${edge.id} missing source`);
    if (!edge.target) errors.push(`Edge ${edge.id} missing target`);
    if (!nodeIds.has(edge.source))
      errors.push(
        `Edge ${edge.id} references non-existent source node ${edge.source}`
      );
    if (!nodeIds.has(edge.target))
      errors.push(
        `Edge ${edge.id} references non-existent target node ${edge.target}`
      );
  });

  return {
    valid: errors.length === 0,
    errors,
  };
};

/**
 * 메인 변환 함수: 허브-스포크 구조의 Flow 데이터로 변환 (프로젝트 허브 중심)
 */
export const transformContextsToFlowData = (
  contexts: (Context | ContextItem)[],
  projects: any[] = [],
  selectedProjectIds: string[] = []
): FlowTransformResult => {
  // 캐시 확인
  const cacheKey = generateCacheKey(contexts, projects, selectedProjectIds);
  const cachedResult = getCachedResult(cacheKey);

  if (cachedResult) {
    if (process.env.NODE_ENV === 'development') {
      console.log('Using cached graph transformation result');
    }
    return cachedResult;
  }

  if (process.env.NODE_ENV === 'development') {
    console.log('Creating hub-spoke structure with:', {
      contexts: contexts.length,
      projects: projects.length,
      selectedProjectIds,
      firstContext: contexts[0],
    });
  }

  let nodes = transformToHubSpokeNodes(contexts, projects, selectedProjectIds);
  const edges = transformToHubSpokeEdges(
    contexts,
    projects,
    selectedProjectIds
  );

  // 전체 레이아웃을 전역 원형 경계 내로 제한 (옵시디언/뇌 구조 느낌)
  nodes = nodes.map(n => {
    const clamped = clampToCircle(n.position.x, n.position.y);
    return { ...n, position: clamped };
  });

  // 데이터 검증
  const validation = validateFlowData(nodes, edges);
  if (!validation.valid) {
    console.warn('Flow data validation failed:', validation.errors);
  }

  const result: FlowTransformResult = {
    nodes,
    edges,
    stats: {
      nodeCount: nodes.length,
      edgeCount: edges.length,
      clusters: projects.length, // 프로젝트 수가 클러스터 수
      averageConnections: 0,
    },
  };

  result.stats = calculateFlowStats(result);

  // 결과를 캐시에 저장
  setCachedResult(cacheKey, result);

  return result;
};

/**
 * 프로젝트별 컨텍스트 그래프 데이터 생성 (호환성 함수)
 */
export const transformProjectContextsToFlowData = (
  projectContexts: any[],
  projectId: string
): FlowTransformResult => {
  // ContextItem을 Context 형식으로 변환
  const contexts: Context[] = projectContexts.map(context => ({
    id: context.id,
    name: context.title,
    description: context.content,
    context_type: context.tags?.[0] || 'document',
    is_active: true,
    document_ids: [],
    created_at: context.createdAt,
    updated_at: context.updatedAt,
    version: context.version,
    content: { content: context.content },
    metadata: {
      tags: context.tags,
      team: context.team,
      projectId: context.projectId,
    },
  }));

  return transformContextsToFlowData(contexts, [], [projectId]);
};
