import { useEffect, useRef } from 'react';

interface UseScrollSnapOptions {
  threshold?: number; // 스크롤 임계값 (px)
  debounceMs?: number; // 디바운스 시간 (ms)
}

export function useScrollSnap(options: UseScrollSnapOptions = {}) {
  const { threshold = 50, debounceMs = 150 } = options;
  const containerRef = useRef<HTMLElement>(null);
  const isScrollingRef = useRef(false);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const sections = container.querySelectorAll('.landing-page-section');
    if (sections.length === 0) return;

    const handleScroll = () => {
      if (isScrollingRef.current) return;

      // 디바운스 처리
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      timeoutRef.current = setTimeout(() => {
        const scrollTop = container.scrollTop;
        const containerHeight = container.clientHeight;
        
        // 현재 섹션 찾기
        let currentSectionIndex = 0;
        let minDistance = Infinity;
        
        sections.forEach((section, index) => {
          const sectionTop = (section as HTMLElement).offsetTop;
          const distance = Math.abs(scrollTop - sectionTop);
          
          if (distance < minDistance) {
            minDistance = distance;
            currentSectionIndex = index;
          }
        });

        // 스크롤 방향 감지
        const currentSection = sections[currentSectionIndex] as HTMLElement;
        const currentSectionTop = currentSection.offsetTop;
        const scrollDiff = scrollTop - currentSectionTop;

        // 임계값을 넘으면 다음/이전 섹션으로 이동
        if (Math.abs(scrollDiff) > threshold) {
          let targetIndex = currentSectionIndex;
          
          if (scrollDiff > 0 && currentSectionIndex < sections.length - 1) {
            // 아래로 스크롤 - 다음 섹션으로
            targetIndex = currentSectionIndex + 1;
          } else if (scrollDiff < 0 && currentSectionIndex > 0) {
            // 위로 스크롤 - 이전 섹션으로
            targetIndex = currentSectionIndex - 1;
          }

          if (targetIndex !== currentSectionIndex) {
            const targetSection = sections[targetIndex] as HTMLElement;
            
            isScrollingRef.current = true;
            
            container.scrollTo({
              top: targetSection.offsetTop,
              behavior: 'smooth'
            });

            // 스크롤 완료 후 플래그 리셋
            setTimeout(() => {
              isScrollingRef.current = false;
            }, 1000);
          }
        }
      }, debounceMs);
    };

    container.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      container.removeEventListener('scroll', handleScroll);
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [threshold, debounceMs]);

  return containerRef;
}
