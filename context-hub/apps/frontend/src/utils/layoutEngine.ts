import { Node, Edge, Position } from 'reactflow';
import { Context } from '../lib/api';
import { ContextItem } from '../types';

export interface LayoutConfig {
  // 그리드 레이아웃 설정
  gridColumns: number;
  gridSpacing: { x: number; y: number };
  
  // 방사형 레이아웃 설정
  radialRadius: number;
  radialLayers: number;
  minNodeDistance: number;
  
  // 전역 설정
  viewportWidth: number;
  viewportHeight: number;
  centerX: number;
  centerY: number;
  
  // 충돌 방지
  collisionPadding: number;
  maxLayoutAttempts: number;
}

export interface ProjectCluster {
  projectId: string;
  projectName: string;
  contexts: (Context | ContextItem)[];
  centerPosition: { x: number; y: number };
  isCollapsed: boolean;
  bounds: {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
  };
}

export interface LayoutResult {
  projectNodes: Node[];
  contextNodes: Node[];
  projectClusters: Map<string, ProjectCluster>;
  bounds: {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
  };
}

// 기본 레이아웃 설정
export const DEFAULT_LAYOUT_CONFIG: LayoutConfig = {
  gridColumns: 3,
  gridSpacing: { x: 450, y: 400 },
  radialRadius: 180,
  radialLayers: 3,
  minNodeDistance: 120,
  viewportWidth: 1200,
  viewportHeight: 800,
  centerX: 600,
  centerY: 400,
  collisionPadding: 20,
  maxLayoutAttempts: 50,
};

/**
 * 충돌 검사 유틸리티
 */
export class CollisionDetector {
  private occupiedAreas: Array<{
    x: number;
    y: number;
    radius: number;
    type: 'project' | 'context';
  }> = [];

  addOccupiedArea(x: number, y: number, radius: number, type: 'project' | 'context') {
    this.occupiedAreas.push({ x, y, radius, type });
  }

  isPositionFree(x: number, y: number, radius: number, minDistance: number): boolean {
    return this.occupiedAreas.every(area => {
      const distance = Math.hypot(x - area.x, y - area.y);
      return distance >= (radius + area.radius + minDistance);
    });
  }

  clear() {
    this.occupiedAreas = [];
  }

  getOccupiedAreas() {
    return [...this.occupiedAreas];
  }
}

/**
 * 그리드 기반 프로젝트 배치 알고리즘
 */
export class GridLayoutEngine {
  private config: LayoutConfig;
  private collisionDetector: CollisionDetector;

  constructor(config: LayoutConfig = DEFAULT_LAYOUT_CONFIG) {
    this.config = config;
    this.collisionDetector = new CollisionDetector();
  }

  /**
   * 프로젝트들을 그리드 형태로 배치
   */
  calculateProjectPositions(projects: any[]): Map<string, { x: number; y: number }> {
    const positions = new Map<string, { x: number; y: number }>();
    this.collisionDetector.clear();

    const { gridColumns, gridSpacing, centerX, centerY } = this.config;
    const totalProjects = projects.length;
    const rows = Math.ceil(totalProjects / gridColumns);

    // 그리드 전체 크기 계산
    const gridWidth = (gridColumns - 1) * gridSpacing.x;
    const gridHeight = (rows - 1) * gridSpacing.y;
    
    // 그리드 시작 위치 (중앙 정렬)
    const startX = centerX - gridWidth / 2;
    const startY = centerY - gridHeight / 2;

    projects.forEach((project, index) => {
      const row = Math.floor(index / gridColumns);
      const col = index % gridColumns;
      
      // 기본 그리드 위치
      let x = startX + col * gridSpacing.x;
      let y = startY + row * gridSpacing.y;

      // 작은 랜덤 오프셋으로 자연스러운 느낌 추가
      const jitterX = (Math.random() - 0.5) * 40;
      const jitterY = (Math.random() - 0.5) * 40;
      x += jitterX;
      y += jitterY;

      // 충돌 검사 및 조정
      const finalPosition = this.findNonCollidingPosition(x, y, 100, 'project');
      positions.set(project.id, finalPosition);
      
      this.collisionDetector.addOccupiedArea(finalPosition.x, finalPosition.y, 100, 'project');
    });

    return positions;
  }

  /**
   * 충돌하지 않는 위치 찾기
   */
  private findNonCollidingPosition(
    preferredX: number, 
    preferredY: number, 
    radius: number, 
    type: 'project' | 'context'
  ): { x: number; y: number } {
    const { minNodeDistance, maxLayoutAttempts } = this.config;

    // 먼저 선호하는 위치에서 충돌 검사
    if (this.collisionDetector.isPositionFree(preferredX, preferredY, radius, minNodeDistance)) {
      return { x: preferredX, y: preferredY };
    }

    // 충돌이 있다면 주변에서 빈 위치 찾기
    for (let attempt = 0; attempt < maxLayoutAttempts; attempt++) {
      const angle = (Math.PI * 2 * attempt) / maxLayoutAttempts;
      const distance = 50 + attempt * 10; // 점점 멀리 탐색
      
      const x = preferredX + Math.cos(angle) * distance;
      const y = preferredY + Math.sin(angle) * distance;

      if (this.collisionDetector.isPositionFree(x, y, radius, minNodeDistance)) {
        return { x, y };
      }
    }

    // 최후의 수단으로 원래 위치 반환
    return { x: preferredX, y: preferredY };
  }
}

/**
 * 방사형 컨텍스트 배치 알고리즘
 */
export class RadialLayoutEngine {
  private config: LayoutConfig;

  constructor(config: LayoutConfig = DEFAULT_LAYOUT_CONFIG) {
    this.config = config;
  }

  /**
   * 프로젝트 주변에 컨텍스트들을 방사형으로 배치
   */
  calculateContextPositions(
    projectPosition: { x: number; y: number },
    contexts: (Context | ContextItem)[],
    isCollapsed: boolean = false
  ): Map<string, { x: number; y: number }> {
    const positions = new Map<string, { x: number; y: number }>();

    if (isCollapsed || contexts.length === 0) {
      return positions;
    }

    const { radialRadius, radialLayers, minNodeDistance } = this.config;
    const localCollisionDetector = new CollisionDetector();

    // 프로젝트 노드 위치를 충돌 영역에 추가
    localCollisionDetector.addOccupiedArea(projectPosition.x, projectPosition.y, 100, 'project');

    contexts.forEach((context, index) => {
      // 동심원 레이어 결정 (밀도에 따라 자동 조정)
      const nodesPerLayer = Math.min(8, Math.max(4, 12 - Math.floor(contexts.length / 6)));
      const layer = Math.floor(index / nodesPerLayer);
      const layerIndex = index % nodesPerLayer;
      
      // 레이어별 반지름 계산
      const currentRadius = radialRadius + layer * minNodeDistance;
      
      // 각도 계산 (레이어별 약간의 회전으로 더 자연스럽게)
      const angleStep = (2 * Math.PI) / nodesPerLayer;
      const baseAngle = angleStep * layerIndex;
      const layerRotation = layer * 0.3; // 레이어별 회전
      const jitterAngle = (Math.random() - 0.5) * 0.2; // 작은 각도 지터
      const finalAngle = baseAngle + layerRotation + jitterAngle;

      // 반지름에도 약간의 변화 추가
      const radiusVariation = 1 + (Math.random() - 0.5) * 0.3;
      const finalRadius = currentRadius * radiusVariation;

      // 최종 위치 계산
      const x = projectPosition.x + Math.cos(finalAngle) * finalRadius;
      const y = projectPosition.y + Math.sin(finalAngle) * finalRadius;

      // 충돌 검사 없이 배치 (방사형은 이미 충돌 최소화됨)
      positions.set(context.id, { x, y });
      localCollisionDetector.addOccupiedArea(x, y, 60, 'context');
    });

    return positions;
  }

  /**
   * 동적 밀도 조정 - 컨텍스트가 많을 때 자동으로 레이어 추가
   */
  calculateOptimalLayers(contextCount: number): { layers: number; nodesPerLayer: number } {
    if (contextCount <= 6) {
      return { layers: 1, nodesPerLayer: contextCount };
    } else if (contextCount <= 14) {
      return { layers: 2, nodesPerLayer: 7 };
    } else if (contextCount <= 24) {
      return { layers: 3, nodesPerLayer: 8 };
    } else {
      // 매우 많은 경우 더 조밀하게
      return { layers: Math.ceil(contextCount / 10), nodesPerLayer: 10 };
    }
  }
}

/**
 * 통합 레이아웃 엔진
 */
export class AdvancedLayoutEngine {
  private gridEngine: GridLayoutEngine;
  private radialEngine: RadialLayoutEngine;
  private config: LayoutConfig;

  constructor(config: LayoutConfig = DEFAULT_LAYOUT_CONFIG) {
    this.config = config;
    this.gridEngine = new GridLayoutEngine(config);
    this.radialEngine = new RadialLayoutEngine(config);
  }

  /**
   * 전체 레이아웃 계산
   */
  calculateLayout(
    projects: any[],
    contextsByProject: Map<string, (Context | ContextItem)[]>,
    collapsedProjects: Set<string> = new Set()
  ): LayoutResult {
    // 1. 프로젝트 노드들을 그리드로 배치
    const projectPositions = this.gridEngine.calculateProjectPositions(projects);

    // 2. 각 프로젝트의 클러스터 정보 생성
    const projectClusters = new Map<string, ProjectCluster>();
    const projectNodes: Node[] = [];
    const contextNodes: Node[] = [];

    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;

    projects.forEach(project => {
      const position = projectPositions.get(project.id);
      if (!position) return;

      const contexts = contextsByProject.get(project.id) || [];
      const isCollapsed = collapsedProjects.has(project.id);

      // 프로젝트별 색상 계산
      const projectColor = this.getProjectColor(project.id);

      // 프로젝트 노드 생성
      const projectNode: Node = {
        id: `project-${project.id}`,
        type: 'projectNode',
        position,
        data: {
          label: project.name,
          description: project.description,
          team: project.team,
          contextCount: contexts.length,
          updatedAt: project.updatedAt,
          projectId: project.id,
          projectColor,
          isCollapsed,
          onToggleCollapse: () => {
            // 이 함수는 컴포넌트에서 주입될 예정
          },
        },
      };
      projectNodes.push(projectNode);

      // 바운더리 업데이트
      minX = Math.min(minX, position.x - 100);
      maxX = Math.max(maxX, position.x + 100);
      minY = Math.min(minY, position.y - 100);
      maxY = Math.max(maxY, position.y + 100);

      // 3. 컨텍스트 노드들을 방사형으로 배치
      const contextPositions = this.radialEngine.calculateContextPositions(
        position,
        contexts,
        isCollapsed
      );

      let clusterMinX = position.x, clusterMaxX = position.x;
      let clusterMinY = position.y, clusterMaxY = position.y;

      contexts.forEach(context => {
        const contextPos = contextPositions.get(context.id);
        if (!contextPos) return;

        const contextNode: Node = {
          id: context.id,
          type: 'customNode',
          position: contextPos,
          data: {
            label: 'title' in context ? context.title : context.name,
            contextType: 'context_type' in context ? context.context_type : (context.tags?.[0] || 'document'),
            description: 'content' in context ? context.content : context.description,
            isActive: 'is_active' in context ? context.is_active : true,
            version: context.version || '1.0.0',
            updatedAt: 'updatedAt' in context ? context.updatedAt : context.updated_at,
            context: context,
            size: 'medium',
            projectId: project.id,
            projectName: project.name,
            projectColor,
            isVisible: !isCollapsed,
          },
        };
        contextNodes.push(contextNode);

        // 클러스터 바운더리 업데이트
        clusterMinX = Math.min(clusterMinX, contextPos.x - 60);
        clusterMaxX = Math.max(clusterMaxX, contextPos.x + 60);
        clusterMinY = Math.min(clusterMinY, contextPos.y - 60);
        clusterMaxY = Math.max(clusterMaxY, contextPos.y + 60);

        // 전체 바운더리 업데이트
        minX = Math.min(minX, contextPos.x - 60);
        maxX = Math.max(maxX, contextPos.x + 60);
        minY = Math.min(minY, contextPos.y - 60);
        maxY = Math.max(maxY, contextPos.y + 60);
      });

      // 프로젝트 클러스터 정보 저장
      projectClusters.set(project.id, {
        projectId: project.id,
        projectName: project.name,
        contexts,
        centerPosition: position,
        isCollapsed,
        bounds: {
          minX: clusterMinX,
          maxX: clusterMaxX,
          minY: clusterMinY,
          maxY: clusterMaxY,
        },
      });
    });

    return {
      projectNodes,
      contextNodes,
      projectClusters,
      bounds: {
        minX: minX === Infinity ? 0 : minX,
        maxX: maxX === -Infinity ? 1200 : maxX,
        minY: minY === Infinity ? 0 : minY,
        maxY: maxY === -Infinity ? 800 : maxY,
      },
    };
  }

  /**
   * 프로젝트별 고유 색상 생성
   */
  private getProjectColor(projectId: string): string {
    if (projectId === 'none') return '#64748b';
    
    let hash = 0;
    for (let i = 0; i < projectId.length; i++) {
      hash = projectId.charCodeAt(i) + ((hash << 5) - hash);
    }
    
    // 골든 앵글로 색상 분산
    const hue = (Math.abs(hash) * 137.508) % 360;
    const saturation = 65;
    const lightness = 50;
    
    return `hsl(${hue}deg ${saturation}% ${lightness}%)`;
  }

  /**
   * 레이아웃 설정 업데이트
   */
  updateConfig(newConfig: Partial<LayoutConfig>) {
    this.config = { ...this.config, ...newConfig };
    this.gridEngine = new GridLayoutEngine(this.config);
    this.radialEngine = new RadialLayoutEngine(this.config);
  }

  /**
   * 레이아웃 애니메이션을 위한 중간 위치 계산
   */
  interpolateLayout(
    fromLayout: LayoutResult,
    toLayout: LayoutResult,
    progress: number // 0-1
  ): LayoutResult {
    const interpolatedProjectNodes = toLayout.projectNodes.map(toNode => {
      const fromNode = fromLayout.projectNodes.find(n => n.id === toNode.id);
      if (!fromNode) return toNode;

      return {
        ...toNode,
        position: {
          x: fromNode.position.x + (toNode.position.x - fromNode.position.x) * progress,
          y: fromNode.position.y + (toNode.position.y - fromNode.position.y) * progress,
        },
      };
    });

    const interpolatedContextNodes = toLayout.contextNodes.map(toNode => {
      const fromNode = fromLayout.contextNodes.find(n => n.id === toNode.id);
      if (!fromNode) return toNode;

      return {
        ...toNode,
        position: {
          x: fromNode.position.x + (toNode.position.x - fromNode.position.x) * progress,
          y: fromNode.position.y + (toNode.position.y - fromNode.position.y) * progress,
        },
      };
    });

    return {
      ...toLayout,
      projectNodes: interpolatedProjectNodes,
      contextNodes: interpolatedContextNodes,
    };
  }
}

// 편의를 위한 팩토리 함수
export function createLayoutEngine(config?: Partial<LayoutConfig>): AdvancedLayoutEngine {
  const finalConfig = { ...DEFAULT_LAYOUT_CONFIG, ...config };
  return new AdvancedLayoutEngine(finalConfig);
}

// 레이아웃 유틸리티 함수들
export const LayoutUtils = {
  /**
   * 두 점 사이의 거리 계산
   */
  distance(p1: { x: number; y: number }, p2: { x: number; y: number }): number {
    return Math.hypot(p1.x - p2.x, p1.y - p2.y);
  },

  /**
   * 바운딩 박스 내에 점이 포함되는지 확인
   */
  isPointInBounds(point: { x: number; y: number }, bounds: { minX: number; maxX: number; minY: number; maxY: number }): boolean {
    return point.x >= bounds.minX && point.x <= bounds.maxX &&
           point.y >= bounds.minY && point.y <= bounds.maxY;
  },

  /**
   * 바운딩 박스 확장
   */
  expandBounds(bounds: { minX: number; maxX: number; minY: number; maxY: number }, padding: number) {
    return {
      minX: bounds.minX - padding,
      maxX: bounds.maxX + padding,
      minY: bounds.minY - padding,
      maxY: bounds.maxY + padding,
    };
  },

  /**
   * 원형 범위 내 랜덤 점 생성
   */
  randomPointInCircle(center: { x: number; y: number }, radius: number): { x: number; y: number } {
    const angle = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.random()) * radius;
    return {
      x: center.x + Math.cos(angle) * r,
      y: center.y + Math.sin(angle) * r,
    };
  },
};