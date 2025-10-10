import { useCallback } from 'react';
import { useReactFlow } from 'reactflow';

interface SearchResult {
  id: string;
  type: 'project' | 'context';
  name: string;
  description?: string;
  projectName?: string;
}

interface UseGraphSearchProps {
  onNodeHighlight?: (nodeId: string | null) => void;
}

export const useGraphSearch = ({ onNodeHighlight }: UseGraphSearchProps = {}) => {
  const { getNodes, fitView, setCenter } = useReactFlow();

  // 노드로 이동 및 확대 (React Flow용)
  const navigateToNode = useCallback((nodeId: string) => {
    try {
      const nodes = getNodes();
      const targetNode = nodes.find(node => node.id === nodeId);
      
      if (!targetNode) {
        console.warn(`Node with id ${nodeId} not found`);
        return;
      }

      // 노드 하이라이트
      onNodeHighlight?.(nodeId);

      // 노드 타입에 따른 줌 레벨 결정
      const nodeType = targetNode.data?.type || 
                      (nodeId.startsWith('project-') ? 'project' : 'context');
      const zoomLevel = nodeType === 'project' ? 1.2 : 1.5;

      // 부드러운 애니메이션으로 이동
      setCenter(targetNode.position.x, targetNode.position.y, {
        zoom: zoomLevel,
        duration: 800,
      });

      // 하이라이트 3초 후 제거
      setTimeout(() => {
        onNodeHighlight?.(null);
      }, 3000);
    } catch (error) {
      console.warn('Failed to navigate to node:', error);
    }
  }, [getNodes, setCenter, onNodeHighlight]);

  // 전체 그래프 보기 (React Flow용)
  const fitToView = useCallback(() => {
    try {
      fitView({ 
        duration: 800, 
        padding: 0.2 
      });
    } catch (error) {
      console.warn('Failed to fit view:', error);
    }
  }, [fitView]);

  // 검색 가능한 모든 노드 데이터 반환 (React Flow 노드 기반)
  const getSearchableNodes = useCallback(() => {
    try {
      const nodes = getNodes();
      const searchableNodes: SearchResult[] = [];

      nodes.forEach((node) => {
        const data = node.data;
        
        if (node.id.startsWith('project-') || data?.type === 'project') {
          searchableNodes.push({
            id: node.id,
            type: 'project',
            name: data?.label || data?.name || node.id.replace('project-', ''),
            description: data?.description || ''
          });
        } else if (data?.type === 'context' || !node.id.startsWith('project-')) {
          // 프로젝트 노드가 아닌 경우 컨텍스트로 간주
          const projectId = data?.projectId;
          let projectName = '';
          
          // 관련 프로젝트 이름 찾기
          if (projectId) {
            const projectNode = nodes.find(n => n.id === `project-${projectId}`);
            projectName = projectNode?.data?.label || projectNode?.data?.name || '';
          }

          searchableNodes.push({
            id: node.id,
            type: 'context',
            name: data?.label || data?.name || data?.title || node.id,
            description: data?.description || data?.content || '',
            projectName: projectName
          });
        }
      });

      return searchableNodes;
    } catch (error) {
      console.warn('Failed to get searchable nodes:', error);
      return [];
    }
  }, [getNodes]);

  // 노드 검색 (이름, 설명 기반)
  const searchNodes = useCallback((searchTerm: string) => {
    const nodes = getSearchableNodes();
    const results: SearchResult[] = [];
    const lowerTerm = searchTerm.toLowerCase();

    if (!searchTerm.trim()) {
      return [];
    }

    nodes.forEach(node => {
      const name = node.name || '';
      const description = node.description || '';
      const projectName = node.projectName || '';
      
      if (name.toLowerCase().includes(lowerTerm) || 
          description.toLowerCase().includes(lowerTerm) ||
          projectName.toLowerCase().includes(lowerTerm)) {
        results.push(node);
      }
    });

    // 관련성 순 정렬
    return results.sort((a, b) => {
      const aNameMatch = a.name.toLowerCase().includes(lowerTerm);
      const bNameMatch = b.name.toLowerCase().includes(lowerTerm);
      
      if (aNameMatch && !bNameMatch) return -1;
      if (!aNameMatch && bNameMatch) return 1;
      
      if (a.type !== b.type) {
        return a.type === 'project' ? -1 : 1;
      }
      
      return a.name.localeCompare(b.name);
    });
  }, [getSearchableNodes]);

  // 특정 프로젝트의 컨텍스트들로 포커스 (React Flow용)
  const focusOnProject = useCallback((projectId: string) => {
    try {
      const nodes = getNodes();
      const projectNodeId = projectId.startsWith('project-') ? projectId : `project-${projectId}`;
      const projectNode = nodes.find(node => node.id === projectNodeId);
      
      if (!projectNode) {
        console.warn(`Project node ${projectNodeId} not found`);
        return;
      }

      // 관련 컨텍스트 노드들 찾기
      const relatedContexts = nodes.filter(node => {
        const data = node.data;
        return data?.projectId === projectId || 
               (data?.projectId === projectId.replace('project-', ''));
      });

      if (relatedContexts.length > 0) {
        // 프로젝트와 관련 컨텍스트들을 모두 포함하는 영역으로 맞추기
        const allNodes = [projectNode, ...relatedContexts];
        
        // 모든 관련 노드들의 바운딩 박스 계산
        const minX = Math.min(...allNodes.map(n => n.position.x));
        const maxX = Math.max(...allNodes.map(n => n.position.x));
        const minY = Math.min(...allNodes.map(n => n.position.y));
        const maxY = Math.max(...allNodes.map(n => n.position.y));
        
        const centerX = (minX + maxX) / 2;
        const centerY = (minY + maxY) / 2;
        
        setCenter(centerX, centerY, {
          zoom: 1.0,
          duration: 800,
        });
      } else {
        // 컨텍스트가 없으면 프로젝트만 포커스
        navigateToNode(projectNodeId);
      }
    } catch (error) {
      console.warn('Failed to focus on project:', error);
    }
  }, [getNodes, setCenter, navigateToNode]);

  return {
    navigateToNode,
    fitToView,
    getSearchableNodes,
    searchNodes,
    focusOnProject
  };
};