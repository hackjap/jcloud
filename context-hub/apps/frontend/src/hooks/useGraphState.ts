import { useState, useCallback, useEffect, useRef } from 'react';
import { Node, Edge, Viewport } from 'reactflow';

interface GraphState {
  viewport: Viewport;
  collapsedProjects: string[];
  selectedNodes: string[];
  highlightedNodes: string[];
  lastSearchTerm: string;
  fisheyeEnabled: boolean;
  focusModeActive: boolean;
  focusNodeId: string | null;
  layoutMode: 'grid' | 'force' | 'circular';
  timestamp: number;
}

interface GraphStateConfig {
  enablePersistence: boolean;
  storageKey: string;
  debounceMs: number;
  maxHistorySize: number;
  autoSaveInterval: number;
}

const DEFAULT_STATE_CONFIG: GraphStateConfig = {
  enablePersistence: true,
  storageKey: 'graph-view-state',
  debounceMs: 1000,
  maxHistorySize: 10,
  autoSaveInterval: 30000 // 30초
};

const DEFAULT_GRAPH_STATE: GraphState = {
  viewport: { x: 0, y: 0, zoom: 1 },
  collapsedProjects: [],
  selectedNodes: [],
  highlightedNodes: [],
  lastSearchTerm: '',
  fisheyeEnabled: false,
  focusModeActive: false,
  focusNodeId: null,
  layoutMode: 'grid',
  timestamp: Date.now()
};

export const useGraphState = (config: Partial<GraphStateConfig> = {}) => {
  const stateConfig = { ...DEFAULT_STATE_CONFIG, ...config };
  const [graphState, setGraphState] = useState<GraphState>(DEFAULT_GRAPH_STATE);
  const [stateHistory, setStateHistory] = useState<GraphState[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  
  const saveTimeoutRef = useRef<NodeJS.Timeout>();
  const autoSaveIntervalRef = useRef<NodeJS.Timeout>();
  
  // 로컬 스토리지에서 상태 로드
  const loadStateFromStorage = useCallback(() => {
    if (!stateConfig.enablePersistence) return;
    
    try {
      const stored = localStorage.getItem(stateConfig.storageKey);
      if (stored) {
        const data = JSON.parse(stored);
        setGraphState({ ...DEFAULT_GRAPH_STATE, ...data, timestamp: Date.now() });
      }
    } catch (error) {
      console.warn('Failed to load graph state from storage:', error);
    }
  }, [stateConfig]);

  // 로컬 스토리지에 상태 저장 (debounced)
  const saveStateToStorage = useCallback(() => {
    if (!stateConfig.enablePersistence) return;
    
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }
    
    saveTimeoutRef.current = setTimeout(() => {
      try {
        localStorage.setItem(stateConfig.storageKey, JSON.stringify(graphState));
      } catch (error) {
        console.warn('Failed to save graph state to storage:', error);
      }
    }, stateConfig.debounceMs);
  }, [graphState, stateConfig]);

  // 상태 히스토리에 추가
  const addToHistory = useCallback((newState: GraphState) => {
    setStateHistory(prev => {
      const newHistory = prev.slice(0, historyIndex + 1);
      newHistory.push(newState);
      
      // 히스토리 크기 제한
      if (newHistory.length > stateConfig.maxHistorySize) {
        newHistory.shift();
      }
      
      return newHistory;
    });
    
    setHistoryIndex(prev => Math.min(prev + 1, stateConfig.maxHistorySize - 1));
  }, [historyIndex, stateConfig.maxHistorySize]);

  // 뷰포트 상태 업데이트
  const updateViewport = useCallback((viewport: Viewport) => {
    const newState = {
      ...graphState,
      viewport,
      timestamp: Date.now()
    };
    
    setGraphState(newState);
    addToHistory(newState);
  }, [graphState, addToHistory]);

  // 프로젝트 접기/펼치기 상태 업데이트
  const updateCollapsedProjects = useCallback((collapsedProjects: string[]) => {
    const newState = {
      ...graphState,
      collapsedProjects,
      timestamp: Date.now()
    };
    
    setGraphState(newState);
    addToHistory(newState);
  }, [graphState, addToHistory]);

  // 선택된 노드 업데이트
  const updateSelectedNodes = useCallback((selectedNodes: string[]) => {
    const newState = {
      ...graphState,
      selectedNodes,
      timestamp: Date.now()
    };
    
    setGraphState(newState);
  }, [graphState]);

  // 하이라이트된 노드 업데이트
  const updateHighlightedNodes = useCallback((highlightedNodes: string[]) => {
    const newState = {
      ...graphState,
      highlightedNodes,
      timestamp: Date.now()
    };
    
    setGraphState(newState);
  }, [graphState]);

  // 검색어 업데이트
  const updateSearchTerm = useCallback((searchTerm: string) => {
    const newState = {
      ...graphState,
      lastSearchTerm: searchTerm,
      timestamp: Date.now()
    };
    
    setGraphState(newState);
  }, [graphState]);

  // Fisheye 효과 상태 업데이트
  const updateFisheyeEnabled = useCallback((enabled: boolean) => {
    const newState = {
      ...graphState,
      fisheyeEnabled: enabled,
      timestamp: Date.now()
    };
    
    setGraphState(newState);
    addToHistory(newState);
  }, [graphState, addToHistory]);

  // 포커스 모드 상태 업데이트
  const updateFocusMode = useCallback((active: boolean, nodeId: string | null = null) => {
    const newState = {
      ...graphState,
      focusModeActive: active,
      focusNodeId: nodeId,
      timestamp: Date.now()
    };
    
    setGraphState(newState);
    addToHistory(newState);
  }, [graphState, addToHistory]);

  // 레이아웃 모드 업데이트
  const updateLayoutMode = useCallback((mode: 'grid' | 'force' | 'circular') => {
    const newState = {
      ...graphState,
      layoutMode: mode,
      timestamp: Date.now()
    };
    
    setGraphState(newState);
    addToHistory(newState);
  }, [graphState, addToHistory]);

  // 상태 전체 업데이트
  const updateGraphState = useCallback((updates: Partial<GraphState>) => {
    const newState = {
      ...graphState,
      ...updates,
      timestamp: Date.now()
    };
    
    setGraphState(newState);
    addToHistory(newState);
  }, [graphState, addToHistory]);

  // Undo 기능
  const undo = useCallback(() => {
    if (historyIndex > 0) {
      const prevState = stateHistory[historyIndex - 1];
      setGraphState(prevState);
      setHistoryIndex(historyIndex - 1);
    }
  }, [stateHistory, historyIndex]);

  // Redo 기능
  const redo = useCallback(() => {
    if (historyIndex < stateHistory.length - 1) {
      const nextState = stateHistory[historyIndex + 1];
      setGraphState(nextState);
      setHistoryIndex(historyIndex + 1);
    }
  }, [stateHistory, historyIndex]);

  // 상태 초기화
  const resetState = useCallback(() => {
    const newState = { ...DEFAULT_GRAPH_STATE, timestamp: Date.now() };
    setGraphState(newState);
    setStateHistory([newState]);
    setHistoryIndex(0);
    
    if (stateConfig.enablePersistence) {
      localStorage.removeItem(stateConfig.storageKey);
    }
  }, [stateConfig]);

  // 상태 내보내기
  const exportState = useCallback(() => {
    return {
      state: graphState,
      history: stateHistory,
      exportTime: new Date().toISOString()
    };
  }, [graphState, stateHistory]);

  // 상태 가져오기
  const importState = useCallback((data: any) => {
    try {
      if (data.state) {
        setGraphState({ ...data.state, timestamp: Date.now() });
      }
      if (data.history && Array.isArray(data.history)) {
        setStateHistory(data.history);
        setHistoryIndex(data.history.length - 1);
      }
    } catch (error) {
      console.warn('Failed to import graph state:', error);
    }
  }, []);

  // 상태 통계
  const getStateStats = useCallback(() => {
    return {
      historySize: stateHistory.length,
      historyIndex,
      canUndo: historyIndex > 0,
      canRedo: historyIndex < stateHistory.length - 1,
      lastModified: new Date(graphState.timestamp).toLocaleString(),
      enablePersistence: stateConfig.enablePersistence
    };
  }, [stateHistory, historyIndex, graphState.timestamp, stateConfig.enablePersistence]);

  // 초기화 시 스토리지에서 로드
  useEffect(() => {
    loadStateFromStorage();
  }, [loadStateFromStorage]);

  // 상태 변경 시 스토리지에 저장
  useEffect(() => {
    saveStateToStorage();
  }, [saveStateToStorage]);

  // 자동 저장 설정
  useEffect(() => {
    if (stateConfig.autoSaveInterval > 0) {
      autoSaveIntervalRef.current = setInterval(() => {
        saveStateToStorage();
      }, stateConfig.autoSaveInterval);
    }
    
    return () => {
      if (autoSaveIntervalRef.current) {
        clearInterval(autoSaveIntervalRef.current);
      }
    };
  }, [stateConfig.autoSaveInterval, saveStateToStorage]);

  // 정리
  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
      if (autoSaveIntervalRef.current) {
        clearInterval(autoSaveIntervalRef.current);
      }
    };
  }, []);

  return {
    // 상태
    graphState,
    stateHistory,
    historyIndex,
    
    // 업데이트 함수
    updateViewport,
    updateCollapsedProjects,
    updateSelectedNodes,
    updateHighlightedNodes,
    updateSearchTerm,
    updateFisheyeEnabled,
    updateFocusMode,
    updateLayoutMode,
    updateGraphState,
    
    // 히스토리 제어
    undo,
    redo,
    
    // 유틸리티
    resetState,
    exportState,
    importState,
    getStateStats
  };
};