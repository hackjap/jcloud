import { describe, it, expect } from 'vitest';
import { Context } from '../../lib/api';
import {
  calculateRelationshipWeight,
  transformContextsToNodes,
  transformContextsToEdges,
  transformContextsToFlowData,
  validateFlowData,
  calculateOptimalLayout,
} from '../transformContextToFlow';

// 테스트용 모의 Context 데이터
const createMockContext = (overrides: Partial<Context> = {}): Context => ({
  id: 'test-id',
  name: 'Test Context',
  description: 'Test description',
  context_type: 'document',
  content: { text: 'test content' },
  document_ids: [],
  version: '1.0.0',
  is_active: true,
  metadata: {},
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z',
  ...overrides,
});

describe('calculateRelationshipWeight', () => {
  it('should calculate high weight for shared documents', () => {
    const contextA = createMockContext({
      id: 'a',
      document_ids: ['doc1', 'doc2', 'doc3']
    });
    
    const contextB = createMockContext({
      id: 'b',
      document_ids: ['doc2', 'doc3', 'doc4']
    });

    const result = calculateRelationshipWeight(contextA, contextB);

    expect(result.weight).toBeGreaterThan(0.5);
    expect(result.type).toBe('document_shared');
    expect(result.reasons).toContain('2 shared documents');
  });

  it('should calculate relationship for type compatibility', () => {
    const apiContext = createMockContext({
      id: 'api',
      context_type: 'api'
    });
    
    const guideContext = createMockContext({
      id: 'guide',
      context_type: 'guide'
    });

    const result = calculateRelationshipWeight(apiContext, guideContext);

    expect(result.weight).toBeGreaterThan(0);
    expect(result.reasons.some(r => r.includes('type relationship'))).toBe(true);
  });

  it('should calculate temporal relationship for recent contexts', () => {
    const now = new Date();
    const recent = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000); // 2 days ago

    const contextA = createMockContext({
      id: 'a',
      updated_at: now.toISOString()
    });
    
    const contextB = createMockContext({
      id: 'b',
      updated_at: recent.toISOString()
    });

    const result = calculateRelationshipWeight(contextA, contextB);

    expect(result.weight).toBeGreaterThan(0);
    expect(result.reasons.some(r => r.includes('days'))).toBe(true);
  });

  it('should calculate metadata-based relationships', () => {
    const contextA = createMockContext({
      id: 'a',
      metadata: {
        tags: ['auth', 'security'],
        version_group: 'v2'
      }
    });
    
    const contextB = createMockContext({
      id: 'b',
      metadata: {
        tags: ['auth', 'api'],
        version_group: 'v2'
      }
    });

    const result = calculateRelationshipWeight(contextA, contextB);

    expect(result.weight).toBeGreaterThan(0);
    expect(result.reasons.some(r => r.includes('common tags'))).toBe(true);
    expect(result.reasons.some(r => r.includes('version group'))).toBe(true);
  });

  it('should return zero weight for unrelated contexts', () => {
    const contextA = createMockContext({
      id: 'a',
      context_type: 'document',
      document_ids: ['doc1'],
      updated_at: '2024-01-01T00:00:00Z',
      metadata: { tags: ['tag1'] }
    });
    
    const contextB = createMockContext({
      id: 'b',
      context_type: 'api',
      document_ids: ['doc2'],
      updated_at: '2024-06-01T00:00:00Z',
      metadata: { tags: ['tag2'] }
    });

    const result = calculateRelationshipWeight(contextA, contextB);

    expect(result.weight).toBe(0);
    expect(result.reasons).toHaveLength(0);
  });
});

describe('transformContextsToNodes', () => {
  it('should return empty array for empty input', () => {
    const result = transformContextsToNodes([]);
    expect(result).toEqual([]);
  });

  it('should transform single context to node', () => {
    const context = createMockContext({
      id: 'test-1',
      name: 'Test Node',
      context_type: 'api'
    });

    const nodes = transformContextsToNodes([context]);

    expect(nodes).toHaveLength(1);
    expect(nodes[0].id).toBe('test-1');
    expect(nodes[0].data.label).toBe('Test Node');
    expect(nodes[0].data.contextType).toBe('api');
    expect(nodes[0].position).toBeDefined();
    expect(nodes[0].style).toBeDefined();
  });

  it('should transform multiple contexts with different types', () => {
    const contexts = [
      createMockContext({ id: '1', context_type: 'api', name: 'API Docs' }),
      createMockContext({ id: '2', context_type: 'guide', name: 'User Guide' }),
      createMockContext({ id: '3', context_type: 'schema', name: 'DB Schema' }),
    ];

    const nodes = transformContextsToNodes(contexts);

    expect(nodes).toHaveLength(3);
    expect(nodes.every(node => node.position && node.style)).toBe(true);
    expect(nodes.map(n => n.data.contextType)).toEqual(['api', 'guide', 'schema']);
  });

  it('should position nodes without overlap', () => {
    const contexts = Array.from({ length: 10 }, (_, i) => 
      createMockContext({ id: `context-${i}`, name: `Context ${i}` })
    );

    const nodes = transformContextsToNodes(contexts);

    // 노드들이 너무 가깝지 않은지 확인
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const nodeA = nodes[i];
        const nodeB = nodes[j];
        const distance = Math.sqrt(
          Math.pow(nodeA.position.x - nodeB.position.x, 2) + 
          Math.pow(nodeA.position.y - nodeB.position.y, 2)
        );
        expect(distance).toBeGreaterThan(70); // 최소 거리 확인
      }
    }
  });
});

describe('transformContextsToEdges', () => {
  it('should return empty array for empty input', () => {
    const result = transformContextsToEdges([]);
    expect(result).toEqual([]);
  });

  it('should create edges for related contexts', () => {
    const contexts = [
      createMockContext({
        id: 'a',
        context_type: 'api',
        document_ids: ['doc1', 'doc2']
      }),
      createMockContext({
        id: 'b',
        context_type: 'guide',
        document_ids: ['doc2', 'doc3']
      })
    ];

    const edges = transformContextsToEdges(contexts);

    expect(edges.length).toBeGreaterThan(0);
    const edge = edges[0];
    expect(edge.source).toBe('a');
    expect(edge.target).toBe('b');
    expect(edge.data.relationship).toBeDefined();
  });

  it('should not create edges for unrelated contexts', () => {
    const contexts = [
      createMockContext({
        id: 'a',
        context_type: 'document',
        document_ids: ['doc1'],
        updated_at: '2024-01-01T00:00:00Z'
      }),
      createMockContext({
        id: 'b',
        context_type: 'api',
        document_ids: ['doc2'],
        updated_at: '2024-06-01T00:00:00Z'
      })
    ];

    const edges = transformContextsToEdges(contexts);
    expect(edges).toHaveLength(0);
  });

  it('should create edges with appropriate styles based on relationship type', () => {
    const contexts = [
      createMockContext({
        id: 'a',
        document_ids: ['shared-doc']
      }),
      createMockContext({
        id: 'b',
        document_ids: ['shared-doc']
      })
    ];

    const edges = transformContextsToEdges(contexts);
    
    expect(edges).toHaveLength(1);
    expect(edges[0].style?.stroke).toBe('#3b82f6'); // document_shared color
    expect(edges[0].data.relationship.type).toBe('document_shared');
  });
});

describe('validateFlowData', () => {
  it('should validate correct flow data', () => {
    const nodes = [
      { id: '1', position: { x: 0, y: 0 }, data: {} },
      { id: '2', position: { x: 100, y: 100 }, data: {} }
    ];
    
    const edges = [
      { id: 'e1-2', source: '1', target: '2' }
    ];

    const result = validateFlowData(nodes, edges);

    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('should detect missing node id', () => {
    const nodes = [
      { position: { x: 0, y: 0 }, data: {} } as any // missing id
    ];
    
    const edges: any[] = [];

    const result = validateFlowData(nodes, edges);

    expect(result.valid).toBe(false);
    expect(result.errors.some(e => e.includes('missing id'))).toBe(true);
  });

  it('should detect invalid edge references', () => {
    const nodes = [
      { id: '1', position: { x: 0, y: 0 }, data: {} }
    ];
    
    const edges = [
      { id: 'e1-2', source: '1', target: '999' } // non-existent target
    ];

    const result = validateFlowData(nodes, edges);

    expect(result.valid).toBe(false);
    expect(result.errors.some(e => e.includes('non-existent target'))).toBe(true);
  });

  it('should detect missing position coordinates', () => {
    const nodes = [
      { id: '1', position: { x: 0 } as any, data: {} } // missing y
    ];
    
    const edges: any[] = [];

    const result = validateFlowData(nodes, edges);

    expect(result.valid).toBe(false);
    expect(result.errors.some(e => e.includes('invalid position'))).toBe(true);
  });
});

describe('transformContextsToFlowData', () => {
  it('should transform contexts to complete flow data', () => {
    const contexts = [
      createMockContext({
        id: '1',
        name: 'Context 1',
        context_type: 'api',
        document_ids: ['doc1']
      }),
      createMockContext({
        id: '2',
        name: 'Context 2',
        context_type: 'guide',
        document_ids: ['doc1']
      })
    ];

    const result = transformContextsToFlowData(contexts);

    expect(result.nodes).toHaveLength(2);
    expect(result.edges.length).toBeGreaterThanOrEqual(0);
    expect(result.stats.nodeCount).toBe(2);
    expect(result.stats.edgeCount).toBe(result.edges.length);
    expect(result.stats.clusters).toBeGreaterThan(0);
    expect(result.stats.averageConnections).toBeGreaterThanOrEqual(0);
  });

  it('should handle empty context array', () => {
    const result = transformContextsToFlowData([]);

    expect(result.nodes).toHaveLength(0);
    expect(result.edges).toHaveLength(0);
    expect(result.stats.nodeCount).toBe(0);
    expect(result.stats.edgeCount).toBe(0);
    expect(result.stats.clusters).toBe(0);
    expect(result.stats.averageConnections).toBe(0);
  });

  it('should generate valid React Flow data', () => {
    const contexts = [
      createMockContext({ id: '1', document_ids: ['doc1'] }),
      createMockContext({ id: '2', document_ids: ['doc1'] }),
      createMockContext({ id: '3', document_ids: ['doc2'] })
    ];

    const result = transformContextsToFlowData(contexts);
    const validation = validateFlowData(result.nodes, result.edges);

    expect(validation.valid).toBe(true);
    expect(validation.errors).toHaveLength(0);
  });

  it('should calculate stats correctly', () => {
    const contexts = [
      createMockContext({ id: '1', document_ids: ['shared'] }),
      createMockContext({ id: '2', document_ids: ['shared'] }),
      createMockContext({ id: '3', document_ids: ['other'] })
    ];

    const result = transformContextsToFlowData(contexts);

    expect(result.stats.nodeCount).toBe(3);
    expect(result.stats.edgeCount).toBe(result.edges.length);
    expect(result.stats.clusters).toBeGreaterThan(0);
    expect(typeof result.stats.averageConnections).toBe('number');
  });
});

describe('calculateOptimalLayout', () => {
  it('should position single context in center', () => {
    const contexts = [createMockContext({ id: '1' })];
    const relationships = new Map();

    const positions = calculateOptimalLayout(contexts, relationships);

    expect(positions.size).toBe(1);
    expect(positions.get('1')).toEqual({ x: 400, y: 300 });
  });

  it('should distribute multiple contexts around center', () => {
    const contexts = Array.from({ length: 5 }, (_, i) => 
      createMockContext({ id: `${i + 1}` })
    );
    const relationships = new Map();

    const positions = calculateOptimalLayout(contexts, relationships);

    expect(positions.size).toBe(5);
    
    // 첫 번째는 중앙에
    expect(positions.get('1')).toEqual({ x: 400, y: 300 });
    
    // 나머지는 중앙 주변에 분산
    for (let i = 2; i <= 5; i++) {
      const pos = positions.get(`${i}`);
      expect(pos).toBeDefined();
      if (pos) {
        const distance = Math.sqrt(
          Math.pow(pos.x - 400, 2) + Math.pow(pos.y - 300, 2)
        );
        expect(distance).toBeGreaterThan(80); // 최소 거리
        expect(distance).toBeLessThan(400); // 최대 거리
      }
    }
  });

  it('should avoid overlapping positions', () => {
    const contexts = Array.from({ length: 10 }, (_, i) => 
      createMockContext({ id: `${i + 1}` })
    );
    const relationships = new Map();

    const positions = calculateOptimalLayout(contexts, relationships);

    const posArray = Array.from(positions.values());
    
    // 모든 노드 쌍이 최소 거리를 유지하는지 확인
    for (let i = 0; i < posArray.length; i++) {
      for (let j = i + 1; j < posArray.length; j++) {
        const distance = Math.sqrt(
          Math.pow(posArray[i].x - posArray[j].x, 2) + 
          Math.pow(posArray[i].y - posArray[j].y, 2)
        );
        expect(distance).toBeGreaterThan(70);
      }
    }
  });
});