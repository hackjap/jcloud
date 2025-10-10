import { useState, useEffect, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { CategoryType, detectCategoryFromPath } from './useNavigation';

export interface FloatingMenuState {
  isVisible: boolean;
  currentCategory: CategoryType;
  animationDelay: number;
}

export function useFloatingMenu() {
  const location = useLocation();
  const [menuState, setMenuState] = useState<FloatingMenuState>({
    isVisible: false,
    currentCategory: null,
    animationDelay: 0
  });

  // 카테고리 변경 감지
  useEffect(() => {
    const detectedCategory = detectCategoryFromPath(location.pathname);
    
    setMenuState(prev => {
      // 같은 카테고리면 상태 변경 없음
      if (prev.currentCategory === detectedCategory) {
        return prev;
      }

      // 새로운 카테고리로 변경
      return {
        isVisible: shouldShowFloatingMenu(detectedCategory),
        currentCategory: detectedCategory,
        animationDelay: prev.currentCategory ? 300 : 0 // 이전 카테고리가 있으면 지연
      };
    });
  }, [location.pathname]);

  // 플로팅 메뉴 표시 여부 결정
  const shouldShowFloatingMenu = useCallback((category: CategoryType): boolean => {
    // Knowledge Base와 LAB 카테고리만 플로팅 메뉴 표시 (하위 메뉴가 2개 이상)
    return category === 'knowledge-base' || category === 'lab';
  }, []);

  // 수동으로 메뉴 표시/숨김
  const setVisible = useCallback((visible: boolean) => {
    setMenuState(prev => ({
      ...prev,
      isVisible: visible
    }));
  }, []);

  // 메뉴 토글
  const toggleMenu = useCallback(() => {
    setMenuState(prev => ({
      ...prev,
      isVisible: !prev.isVisible
    }));
  }, []);

  return {
    menuState,
    setVisible,
    toggleMenu,
    shouldShowFloatingMenu
  };
}