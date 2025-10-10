import { useState, useEffect, useCallback } from 'react';
import { useLocation } from 'react-router-dom';

// 카테고리 타입 정의 (고정 메뉴 구조로 단순화)
export type CategoryType = 'main-content' | null;

// 네비게이션 상태 인터페이스
export interface NavigationState {
  currentCategory: CategoryType;
  activeSubMenu: string | null;
  floatingMenuVisible: boolean;
  hoverState: {
    category: CategoryType;
    item: string | null;
  };
}

// 카테고리 설정 (고정 3개 메뉴)
export const categoryConfig = {
  'main-content': {
    id: 'main-content',
    name: 'Main Navigation',
    icon: 'BookOpen',
    mainPath: '/contexts',
    gradient: 'from-primary-600 to-primary-700',
    items: [
      { name: 'Contexts', path: '/contexts', icon: 'BookOpen', main: true },
      { name: 'Knowledge Graph', path: '/graph-view', icon: 'Network' },
      { name: 'MCP Server', path: '/mcp-server', icon: 'McpLogo' }
    ]
  }
} as const;

// 경로에서 카테고리를 감지하는 함수 (고정 메뉴를 위한 단순화)
export const detectCategoryFromPath = (pathname: string): CategoryType => {
  // 모든 주요 페이지에서 플로팅 네비게이션 표시 (홈 페이지와 워크스페이스 관리 페이지 제외)
  if (
    pathname.startsWith('/contexts') ||
    pathname.startsWith('/context/') ||
    pathname.startsWith('/graph-view') ||
    pathname.startsWith('/mcp-server') ||
    pathname.startsWith('/upload') ||
    pathname.startsWith('/projects') ||
    pathname.startsWith('/changelog') ||
    pathname.startsWith('/landing') ||
    pathname.startsWith('/lab')
  ) {
    return 'main-content';
  }
  // 홈 페이지(/)와 워크스페이스 관리 페이지에서 플로팅 네비게이션 숨김
  return null;
};

// 네비게이션 상태 관리 훅
export function useNavigation() {
  const location = useLocation();
  
  const [navigationState, setNavigationState] = useState<NavigationState>({
    currentCategory: null,
    activeSubMenu: null,
    floatingMenuVisible: false,
    hoverState: {
      category: null,
      item: null
    }
  });

  // 현재 경로를 기반으로 카테고리 감지
  useEffect(() => {
    const detectedCategory = detectCategoryFromPath(location.pathname);
    
    setNavigationState(prev => ({
      ...prev,
      currentCategory: detectedCategory,
      activeSubMenu: location.pathname,
      // 카테고리가 변경되었고, 해당 카테고리에 하위 메뉴가 1개 이상 있을 때 플로팅 메뉴 표시
      floatingMenuVisible: detectedCategory !== null && 
        (categoryConfig[detectedCategory]?.items.length >= 1)
    }));
  }, [location.pathname]);

  // 플로팅 메뉴 표시/숨김
  const setFloatingMenuVisible = useCallback((visible: boolean) => {
    setNavigationState(prev => ({
      ...prev,
      floatingMenuVisible: visible
    }));
  }, []);

  // 호버 상태 업데이트
  const setHoverState = useCallback((category: CategoryType, item: string | null = null) => {
    setNavigationState(prev => ({
      ...prev,
      hoverState: { category, item }
    }));
  }, []);

  // 현재 카테고리의 설정 가져오기
  const getCurrentCategoryConfig = useCallback(() => {
    if (!navigationState.currentCategory) return null;
    return categoryConfig[navigationState.currentCategory];
  }, [navigationState.currentCategory]);

  // 특정 카테고리의 설정 가져오기
  const getCategoryConfig = useCallback((category: CategoryType) => {
    if (!category) return null;
    return categoryConfig[category];
  }, []);

  return {
    navigationState,
    setFloatingMenuVisible,
    setHoverState,
    getCurrentCategoryConfig,
    getCategoryConfig,
    categoryConfig,
    detectCategoryFromPath
  };
}
