/**
 * Context Hub - Accessibility Hook
 * prefers-reduced-motion 미디어 쿼리 감지
 */

import { useState, useEffect } from 'react';

/**
 * 사용자의 모션 감소 설정을 감지하는 React Hook
 * @returns boolean - 사용자가 모션 감소를 선호하면 true
 */
export function usePrefersReducedMotion(): boolean {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    // 미디어 쿼리 객체 생성
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    
    // 초기값 설정
    setPrefersReducedMotion(mediaQuery.matches);
    
    // 미디어 쿼리 변경 감지 핸들러
    const handleChange = (event: MediaQueryListEvent) => {
      setPrefersReducedMotion(event.matches);
    };
    
    // 이벤트 리스너 등록
    mediaQuery.addEventListener('change', handleChange);
    
    // 클린업 함수
    return () => {
      mediaQuery.removeEventListener('change', handleChange);
    };
  }, []);

  return prefersReducedMotion;
}