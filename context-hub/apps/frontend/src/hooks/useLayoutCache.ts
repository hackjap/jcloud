import { useState, useCallback, useRef, useEffect } from 'react';
import { Node, Edge } from 'reactflow';

interface LayoutCacheEntry {
  layout: {
    nodes: Node[];
    edges: Edge[];
  };
  timestamp: number;
  viewportState: {
    x: number;
    y: number;
    zoom: number;
  };
  metadata: {
    projectCount: number;
    contextCount: number;
    collapsedProjects: string[];
  };
}

interface LayoutCacheConfig {
  maxCacheSize: number;
  cacheExpiryMs: number;
  enablePersistence: boolean;
  storageKey: string;
}

const DEFAULT_CACHE_CONFIG: LayoutCacheConfig = {
  maxCacheSize: 20,
  cacheExpiryMs: 10 * 60 * 1000, // 10분
  enablePersistence: true,
  storageKey: 'graph-layout-cache'
};

export const useLayoutCache = (config: Partial<LayoutCacheConfig> = {}) => {
  const cacheConfig = { ...DEFAULT_CACHE_CONFIG, ...config };
  const cache = useRef(new Map<string, LayoutCacheEntry>());
  const [cacheStats, setCacheStats] = useState({
    size: 0,
    hitCount: 0,
    missCount: 0,
    lastAccess: null as Date | null
  });

  // 캐시 키 생성
  const generateCacheKey = useCallback((
    projects: any[],
    contextsByProject: Record<string, any[]>,
    collapsedProjects: string[]
  ) => {
    const projectIds = projects.map(p => p.id).sort().join(',');
    const contextCounts = Object.entries(contextsByProject)
      .map(([projectId, contexts]) => `${projectId}:${contexts.length}`)
      .sort()
      .join(';');
    const collapsed = [...collapsedProjects].sort().join(',');
    
    return `${projectIds}|${contextCounts}|${collapsed}`;
  }, []);

  // 로컬 스토리지에서 캐시 로드
  const loadCacheFromStorage = useCallback(() => {
    if (!cacheConfig.enablePersistence) return;
    
    try {
      const stored = localStorage.getItem(cacheConfig.storageKey);
      if (stored) {
        const data = JSON.parse(stored);
        const now = Date.now();
        
        // 만료된 항목 제거
        Object.entries(data).forEach(([key, entry]: [string, any]) => {
          if (now - entry.timestamp < cacheConfig.cacheExpiryMs) {
            cache.current.set(key, entry);
          }
        });
        
        setCacheStats(prev => ({ ...prev, size: cache.current.size }));
      }
    } catch (error) {
      console.warn('Failed to load layout cache from storage:', error);
    }
  }, [cacheConfig]);

  // 로컬 스토리지에 캐시 저장
  const saveCacheToStorage = useCallback(() => {
    if (!cacheConfig.enablePersistence) return;
    
    try {
      const data = Object.fromEntries(cache.current.entries());
      localStorage.setItem(cacheConfig.storageKey, JSON.stringify(data));
    } catch (error) {
      console.warn('Failed to save layout cache to storage:', error);
    }
  }, [cacheConfig]);

  // 캐시에서 레이아웃 조회
  const getLayout = useCallback((
    projects: any[],
    contextsByProject: Record<string, any[]>,
    collapsedProjects: string[]
  ): LayoutCacheEntry | null => {
    const key = generateCacheKey(projects, contextsByProject, collapsedProjects);
    const entry = cache.current.get(key);
    
    if (entry) {
      const now = Date.now();
      if (now - entry.timestamp < cacheConfig.cacheExpiryMs) {
        setCacheStats(prev => ({
          ...prev,
          hitCount: prev.hitCount + 1,
          lastAccess: new Date()
        }));
        return entry;
      } else {
        // 만료된 엔트리 삭제
        cache.current.delete(key);
        setCacheStats(prev => ({ ...prev, size: cache.current.size }));
      }
    }
    
    setCacheStats(prev => ({
      ...prev,
      missCount: prev.missCount + 1,
      lastAccess: new Date()
    }));
    return null;
  }, [generateCacheKey, cacheConfig.cacheExpiryMs]);

  // 캐시에 레이아웃 저장
  const setLayout = useCallback((
    projects: any[],
    contextsByProject: Record<string, any[]>,
    collapsedProjects: string[],
    layout: { nodes: Node[]; edges: Edge[] },
    viewportState: { x: number; y: number; zoom: number }
  ) => {
    const key = generateCacheKey(projects, contextsByProject, collapsedProjects);
    
    const entry: LayoutCacheEntry = {
      layout: {
        nodes: JSON.parse(JSON.stringify(layout.nodes)), // Deep copy
        edges: JSON.parse(JSON.stringify(layout.edges))  // Deep copy
      },
      timestamp: Date.now(),
      viewportState: { ...viewportState },
      metadata: {
        projectCount: projects.length,
        contextCount: Object.values(contextsByProject).flat().length,
        collapsedProjects: [...collapsedProjects]
      }
    };

    // 캐시 크기 제한
    if (cache.current.size >= cacheConfig.maxCacheSize) {
      // 가장 오래된 항목 삭제 (LRU)
      const oldestKey = [...cache.current.entries()]
        .sort(([, a], [, b]) => a.timestamp - b.timestamp)[0][0];
      cache.current.delete(oldestKey);
    }

    cache.current.set(key, entry);
    setCacheStats(prev => ({ ...prev, size: cache.current.size }));
    
    // 비동기로 스토리지에 저장
    setTimeout(saveCacheToStorage, 0);
  }, [generateCacheKey, cacheConfig.maxCacheSize, saveCacheToStorage]);

  // 캐시 정리
  const clearCache = useCallback(() => {
    cache.current.clear();
    setCacheStats({
      size: 0,
      hitCount: 0,
      missCount: 0,
      lastAccess: null
    });
    
    if (cacheConfig.enablePersistence) {
      localStorage.removeItem(cacheConfig.storageKey);
    }
  }, [cacheConfig]);

  // 만료된 항목 정리
  const cleanupExpiredEntries = useCallback(() => {
    const now = Date.now();
    let cleaned = 0;
    
    for (const [key, entry] of cache.current.entries()) {
      if (now - entry.timestamp >= cacheConfig.cacheExpiryMs) {
        cache.current.delete(key);
        cleaned++;
      }
    }
    
    if (cleaned > 0) {
      setCacheStats(prev => ({ ...prev, size: cache.current.size }));
      saveCacheToStorage();
    }
    
    return cleaned;
  }, [cacheConfig.cacheExpiryMs, saveCacheToStorage]);

  // 캐시 통계
  const getCacheStats = useCallback(() => {
    const hitRate = cacheStats.hitCount + cacheStats.missCount > 0 
      ? (cacheStats.hitCount / (cacheStats.hitCount + cacheStats.missCount) * 100).toFixed(2)
      : '0.00';
    
    return {
      ...cacheStats,
      hitRate: `${hitRate}%`,
      maxSize: cacheConfig.maxCacheSize,
      expiryMs: cacheConfig.cacheExpiryMs
    };
  }, [cacheStats, cacheConfig]);

  // 초기화 시 스토리지에서 로드
  useEffect(() => {
    loadCacheFromStorage();
  }, [loadCacheFromStorage]);

  // 주기적으로 만료된 항목 정리 (5분마다)
  useEffect(() => {
    const interval = setInterval(cleanupExpiredEntries, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [cleanupExpiredEntries]);

  // 컴포넌트 언마운트 시 스토리지에 저장
  useEffect(() => {
    return () => {
      saveCacheToStorage();
    };
  }, [saveCacheToStorage]);

  return {
    // 캐시 조작
    getLayout,
    setLayout,
    clearCache,
    
    // 유틸리티
    cleanupExpiredEntries,
    getCacheStats,
    
    // 상태
    cacheStats
  };
};