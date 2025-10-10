import { useEffect, useRef } from 'react';

interface UseSearchNavigationProps {
  selectedIndex: number;
  searchResultsLength: number;
}

export const useSearchNavigation = ({ selectedIndex, searchResultsLength }: UseSearchNavigationProps) => {
  const resultRefs = useRef<(HTMLDivElement | null)[]>([]);

  // 선택된 항목이 변경될 때 스크롤 처리
  useEffect(() => {
    if (selectedIndex >= 0 && selectedIndex < searchResultsLength && resultRefs.current[selectedIndex]) {
      resultRefs.current[selectedIndex]?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest'
      });
    }
  }, [selectedIndex, searchResultsLength]);

  // 검색 결과 요소에 ref를 할당하는 함수
  const setResultRef = (index: number) => (el: HTMLDivElement | null) => {
    resultRefs.current[index] = el;
  };

  return {
    setResultRef
  };
}; 