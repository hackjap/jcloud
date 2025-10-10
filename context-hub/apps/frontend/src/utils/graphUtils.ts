import { Node, Edge } from 'reactflow';
import { Context } from '../lib/api';

export interface GraphData {
  nodes: Node[];
  edges: Edge[];
}

/**
 * 컨텍스트 타입별 노드 스타일을 정의합니다. (Obsidian 스타일)
 */
export const getNodeStyle = (contextType: string) => {
  const styles = {
    document: {
      backgroundColor: '#1e293b', // slate-800
      color: '#f1f5f9', // slate-100
      border: '1px solid #475569', // slate-600
      boxShadow: '0 4px 12px rgba(30, 41, 59, 0.3), 0 0 0 1px rgba(148, 163, 184, 0.1)',
    },
    api: {
      backgroundColor: '#1e1b4b', // indigo-900
      color: '#e0e7ff', // indigo-100
      border: '1px solid #4338ca', // indigo-700
      boxShadow: '0 4px 12px rgba(67, 56, 202, 0.3), 0 0 0 1px rgba(129, 140, 248, 0.2)',
    },
    guide: {
      backgroundColor: '#4c1d95', // violet-900
      color: '#ede9fe', // violet-100
      border: '1px solid #7c3aed', // violet-600
      boxShadow: '0 4px 12px rgba(124, 58, 237, 0.3), 0 0 0 1px rgba(196, 181, 253, 0.2)',
    },
    schema: {
      backgroundColor: '#92400e', // amber-700
      color: '#fef3c7', // amber-100
      border: '1px solid #d97706', // amber-600
      boxShadow: '0 4px 12px rgba(217, 119, 6, 0.3), 0 0 0 1px rgba(252, 211, 77, 0.2)',
    },
    default: {
      backgroundColor: '#374151', // gray-700
      color: '#f9fafb', // gray-50
      border: '1px solid #6b7280', // gray-500
      boxShadow: '0 4px 12px rgba(55, 65, 81, 0.3), 0 0 0 1px rgba(156, 163, 175, 0.1)',
    },
  };

  return styles[contextType as keyof typeof styles] || styles.default;
};

/**
 * 컨텍스트 타입별 엣지 색상을 정의합니다.
 */
export const getEdgeStyle = (sourceType?: string, targetType?: string) => {
  // 노드 타입에 따른 엣지 색상 매핑
  const typeColors = {
    document: '#64748b', // slate-500
    api: '#6366f1', // indigo-500  
    guide: '#8b5cf6', // violet-500
    schema: '#f59e0b', // amber-500
    default: '#9ca3af', // gray-400
  };

  const sourceColor = typeColors[sourceType as keyof typeof typeColors] || typeColors.default;
  const targetColor = typeColors[targetType as keyof typeof typeColors] || typeColors.default;
  
  return {
    stroke: `url(#gradient-${sourceType || 'default'}-${targetType || 'default'})`,
    strokeWidth: 2,
    opacity: 0.6,
  };
};

/**
 * 무작위 위치 생성 함수 (옵시디언 스타일)
 */
const generateRandomPosition = (centerX: number, centerY: number, minDistance: number = 150, maxDistance: number = 400) => {
  const angle = Math.random() * 2 * Math.PI;
  const distance = minDistance + Math.random() * (maxDistance - minDistance);
  
  return {
    x: centerX + Math.cos(angle) * distance,
    y: centerY + Math.sin(angle) * distance,
  };
};

/**
 * 노드 간 거리 확인 함수
 */
const getDistance = (pos1: { x: number; y: number }, pos2: { x: number; y: number }) => {
  return Math.sqrt(Math.pow(pos1.x - pos2.x, 2) + Math.pow(pos1.y - pos2.y, 2));
};

/**
 * 컨텍스트 데이터를 ReactFlow 노드로 변환합니다. (무작위 배치)
 */
export const convertContextsToNodes = (contexts: Context[]): Node[] => {
  const centerX = 400;
  const centerY = 300;
  const usedPositions: { x: number; y: number }[] = [];
  const minNodeDistance = 80; // 노드 간 최소 거리

  return contexts.map((context, index) => {
    const style = getNodeStyle(context.context_type);
    
    // 무작위 위치 생성 (다른 노드와 충돌하지 않도록)
    let position: { x: number; y: number } = generateRandomPosition(centerX, centerY, 100, 350);
    let attempts = 0;
    const maxAttempts = 50;
    
    while (
      attempts < maxAttempts && 
      usedPositions.some(usedPos => getDistance(position, usedPos) < minNodeDistance)
    ) {
      position = generateRandomPosition(centerX, centerY, 100, 350);
      attempts++;
    }
    
    usedPositions.push(position);

    return {
      id: context.id,
      type: 'obsidianNode',
      position,
      data: { 
        label: context.name,
        context: context,
        contextType: context.context_type,
      },
      style: {
        // 원형 노드 스타일 (크기 축소)
        width: '48px',
        height: '48px',
        borderRadius: '50%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: '12px',
        fontWeight: '500',
        transition: 'all 0.2s ease-in-out',
        ...style,
      },
    };
  });
};

/**
 * 컨텍스트 간의 관계를 기반으로 엣지를 생성합니다.
 * document_ids 기반으로 관련성을 판단합니다.
 */
export const generateEdgesFromContexts = (contexts: Context[]): Edge[] => {
  const edges: Edge[] = [];
  const edgeSet = new Set<string>(); // 중복 엣지 방지

  for (let i = 0; i < contexts.length; i++) {
    for (let j = i + 1; j < contexts.length; j++) {
      const contextA = contexts[i];
      const contextB = contexts[j];

      // 공통 document_ids가 있는지 확인
      const commonDocuments = contextA.document_ids.filter(docId => 
        contextB.document_ids.includes(docId)
      );

      if (commonDocuments.length > 0) {
        const edgeId = `${contextA.id}-${contextB.id}`;
        const reverseEdgeId = `${contextB.id}-${contextA.id}`;

        // 중복 엣지 방지
        if (!edgeSet.has(edgeId) && !edgeSet.has(reverseEdgeId)) {
          const edgeStyle = getEdgeStyle(contextA.context_type, contextB.context_type);
          edges.push({
            id: edgeId,
            source: contextA.id,
            target: contextB.id,
            type: 'obsidianEdge', // 커스텀 엣지 타입 사용
            animated: false,
            style: {
              ...edgeStyle,
              strokeWidth: Math.min(commonDocuments.length + 1, 4),
            },
            data: {
              commonDocuments,
              relationship: 'shared_documents',
              sourceType: contextA.context_type,
              targetType: contextB.context_type,
            },
          });
          edgeSet.add(edgeId);
        }
      }
    }
  }

  return edges;
};

/**
 * 컨텍스트 타입별로 관련성을 판단하여 엣지를 생성합니다.
 */
export const generateTypeBasedEdges = (contexts: Context[]): Edge[] => {
  const edges: Edge[] = [];
  const typeRelations = {
    'api': ['guide', 'schema'],
    'guide': ['api', 'document'],
    'schema': ['api', 'document'],
    'document': ['guide', 'schema'],
  };

  for (let i = 0; i < contexts.length; i++) {
    for (let j = i + 1; j < contexts.length; j++) {
      const contextA = contexts[i];
      const contextB = contexts[j];

      const relatedTypes = typeRelations[contextA.context_type as keyof typeof typeRelations] || [];
      
      if (relatedTypes.includes(contextB.context_type)) {
        const edgeStyle = getEdgeStyle(contextA.context_type, contextB.context_type);
        edges.push({
          id: `type-${contextA.id}-${contextB.id}`,
          source: contextA.id,
          target: contextB.id,
          type: 'obsidianEdge',
          animated: false,
          style: {
            ...edgeStyle,
            strokeWidth: 1,
            strokeDasharray: '5,5',
            opacity: 0.4,
          },
          data: {
            relationship: 'type_based',
            sourceType: contextA.context_type,
            targetType: contextB.context_type,
          },
        });
      }
    }
  }

  return edges;
};

/**
 * 중앙 'Context' 노드를 생성합니다. (Obsidian 스타일 - 강조 색상)
 */
const createCentralContextNode = (): Node => {
  return {
    id: 'central-context',
    type: 'obsidianNode',
    position: { x: 300, y: 300 },
    data: { 
      label: 'Context',
      isCenter: true,
      contextType: 'central',
    },
    style: {
      backgroundColor: '#3b82f6', // blue-500 (강조 색상)
      color: '#ffffff', // white
      border: '2px solid #2563eb', // blue-600
      borderRadius: '16px',
      padding: '20px 24px',
      fontSize: '18px',
      fontWeight: '600',
      minWidth: '140px',
      textAlign: 'center',
      boxShadow: '0 8px 20px rgba(59, 130, 246, 0.4), 0 0 0 1px rgba(147, 197, 253, 0.3)',
      transition: 'all 0.3s ease-in-out',
    },
  };
};

/**
 * 중앙 노드에 연결된 컨텍스트 노드들을 생성합니다. (무작위 배치)
 */
export const convertContextsToNodesWithCenter = (contexts: Context[]): Node[] => {
  const nodes: Node[] = [];
  const centerX = 400;
  const centerY = 300;
  const usedPositions: { x: number; y: number }[] = [];
  const minNodeDistance = 80;
  
  // 중앙 Context 노드 추가
  nodes.push(createCentralContextNode());
  
  // 컨텍스트 노드들을 무작위로 배치
  contexts.forEach((context, index) => {
    const style = getNodeStyle(context.context_type);
    
    // 무작위 위치 생성 (중앙 노드와 다른 노드들과 충돌하지 않도록)
    let position: { x: number; y: number } = generateRandomPosition(centerX, centerY, 120, 380);
    let attempts = 0;
    const maxAttempts = 50;
    
    while (
      attempts < maxAttempts && 
      (getDistance(position, { x: centerX, y: centerY }) < 120 || // 중앙 노드와의 거리
       usedPositions.some(usedPos => getDistance(position, usedPos) < minNodeDistance))
    ) {
      position = generateRandomPosition(centerX, centerY, 120, 380);
      attempts++;
    }
    
    usedPositions.push(position);

    nodes.push({
      id: context.id,
      type: 'obsidianNode',
      position,
      data: { 
        label: context.name,
        context: context,
        contextType: context.context_type,
      },
      style: {
        // 원형 노드 스타일 (크기 축소)
        width: '48px',
        height: '48px',
        borderRadius: '50%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: '12px',
        fontWeight: '500',
        transition: 'all 0.2s ease-in-out',
        ...style,
      },
    });
  });

  return nodes;
};

/**
 * 모든 컨텍스트를 중앙 'Context' 노드에 연결하는 엣지를 생성합니다.
 */
export const generateCentralEdges = (contexts: Context[]): Edge[] => {
  return contexts.map(context => ({
    id: `central-${context.id}`,
    source: 'central-context',
    target: context.id,
    type: 'obsidianEdge',
    animated: false,
    style: {
      stroke: '#6b7280', // gray-500
      strokeWidth: 2,
    },
    data: {
      relationship: 'central_connection',
    },
  }));
};

/**
 * 컨텍스트 데이터를 ReactFlow 그래프 데이터로 변환합니다.
 * 중앙 'Context' 노드를 생성하고 모든 컨텍스트를 여기에 연결합니다.
 */
export const convertContextsToGraphData = (contexts: Context[]): GraphData => {
  if (contexts.length === 0) {
    return { nodes: [], edges: [] };
  }

  // 중앙 노드가 포함된 노드들 생성
  const nodes = convertContextsToNodesWithCenter(contexts);
  
  // 모든 컨텍스트를 중앙 노드에 연결하는 엣지 생성
  const edges = generateCentralEdges(contexts);

  return { nodes, edges };
};

/**
 * 그래프 통계를 계산합니다.
 */
export const calculateGraphStats = (graphData: GraphData) => {
  const { nodes, edges } = graphData;
  
  // 중앙 노드가 있는 경우 문서 수에서 제외
  const hasCentralNode = nodes.some(node => node.id === 'central-context');
  const documentCount = hasCentralNode ? nodes.length - 1 : nodes.length;
  
  // 중앙 노드 구조에서는 기본적으로 1개의 클러스터
  const clusterCount = documentCount > 0 ? 1 : 0;
  
  return {
    documents: documentCount,
    connections: edges.length,
    clusters: clusterCount,
  };
};

/**
 * 연결된 노드 그룹(클러스터)을 계산합니다.
 */
const calculateClusters = (nodes: Node[], edges: Edge[]): string[][] => {
  const nodeIds = new Set(nodes.map(n => n.id));
  const adjacencyList = new Map<string, Set<string>>();
  
  // 인접 리스트 생성
  nodes.forEach(node => {
    adjacencyList.set(node.id, new Set());
  });
  
  edges.forEach(edge => {
    adjacencyList.get(edge.source)?.add(edge.target);
    adjacencyList.get(edge.target)?.add(edge.source);
  });
  
  const visited = new Set<string>();
  const clusters: string[][] = [];
  
  // DFS를 사용하여 연결된 컴포넌트 찾기
  const dfs = (nodeId: string, cluster: string[]) => {
    visited.add(nodeId);
    cluster.push(nodeId);
    
    const neighbors = adjacencyList.get(nodeId) || new Set();
    neighbors.forEach(neighborId => {
      if (!visited.has(neighborId)) {
        dfs(neighborId, cluster);
      }
    });
  };
  
  nodeIds.forEach(nodeId => {
    if (!visited.has(nodeId)) {
      const cluster: string[] = [];
      dfs(nodeId, cluster);
      clusters.push(cluster);
    }
  });
  
  return clusters;
};