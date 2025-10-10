/**
 * StickyContainer 컴포넌트 - 스크롤 시 화면에 고정되는 컨테이너
 * Context Hub 디자인 시스템에 맞게 구현
 */

import React, { useEffect, useRef, useState, forwardRef, useCallback } from 'react';
import { cn } from './utils';

export interface StickyContainerProps {
  /** 스티키 컨테이너 내부에 표시될 컨텐츠 */
  children: React.ReactNode;
  /** sticky 위치 ('top' | 'bottom') */
  position?: 'top' | 'bottom';
  /** sticky 위치 오프셋(px) */
  offset?: number;
  /** sticky 활성화 시 적용할 추가 클래스명 */
  activeClassName?: string;
  /** 기본 클래스명 */
  className?: string;
  /** sticky 상태 감지 여부 */
  detectSticky?: boolean;
  /** sticky 상태 변경 콜백 */
  onStickyChange?: (isSticky: boolean) => void;
  /** z-index 값 */
  zIndex?: number;
  /** 애니메이션 타입 */
  animationType?: 'fade' | 'slide' | 'scale' | 'none';
  /** 애니메이션 지속 시간 */
  animationDuration?: 'duration-150' | 'duration-300' | 'duration-500' | 'duration-700';
  /** 애니메이션 완전 비활성화 */
  disableAnimation?: boolean;
}

export const StickyContainer = forwardRef<HTMLDivElement, StickyContainerProps>(
  (
    {
      children,
      position = 'top',
      offset = 0,
      activeClassName = '',
      className = '',
      detectSticky = false,
      onStickyChange,
      zIndex = 50,
      animationType = 'slide',
      animationDuration = 'duration-300',
      disableAnimation = false,
      ...props
    },
    ref
  ) => {
    const [isSticky, setIsSticky] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);
    const sentinelRef = useRef<HTMLDivElement>(null);

    // ref를 조합하여 사용
    const combinedRef = useCallback((node: HTMLDivElement) => {
      containerRef.current = node;
      if (typeof ref === 'function') {
        ref(node);
      } else if (ref) {
        ref.current = node;
      }
    }, [ref]);

    useEffect(() => {
      if (!detectSticky || !sentinelRef.current) return;

      const sentinel = sentinelRef.current;
      
      const observer = new IntersectionObserver(
        ([entry]) => {
          // top sticky의 경우: sentinel이 보이지 않으면 sticky 상태
          // bottom sticky의 경우: sentinel이 보이지 않으면 sticky 상태
          const sticky = !entry.isIntersecting;
          
          if (sticky !== isSticky) {
            setIsSticky(sticky);
            onStickyChange?.(sticky);
          }
        },
        {
          threshold: 0,
          rootMargin: position === 'top' ? `-${offset}px 0px 0px 0px` : `0px 0px -${offset}px 0px`,
        }
      );

      observer.observe(sentinel);

      return () => {
        observer.disconnect();
      };
    }, [detectSticky, offset, position, isSticky, onStickyChange]);

    // 애니메이션 클래스 생성
    const getAnimationClasses = () => {
      if (disableAnimation || animationType === 'none') return '';
      
      const baseAnimation = `animate-in ${animationDuration}`;
      
      switch (animationType) {
        case 'fade':
          return `${baseAnimation} fade-in`;
        case 'slide':
          return position === 'top' 
            ? `${baseAnimation} fade-in slide-in-from-top-2`
            : `${baseAnimation} fade-in slide-in-from-bottom-2`;
        case 'scale':
          return `${baseAnimation} fade-in zoom-in-95`;
        default:
          return '';
      }
    };

    // 기본 스타일 클래스
    const baseClasses = cn(
      'transition-all ease-in-out',
      animationDuration,
      className
    );

    // sticky 상태일 때 추가 스타일
    const stickyClasses = cn(
      'shadow-lg backdrop-blur-sm bg-white/95 border-b border-gray-200/60',
      getAnimationClasses(),
      activeClassName
    );

    // sticky 위치 스타일
    const stickyPositionStyle = {
      position: 'sticky' as const,
      [position]: `${offset}px`,
      zIndex,
    };

    return (
      <>
        {/* Sentinel 요소 - sticky 상태 감지용 */}
        {detectSticky && (
          <div
            ref={sentinelRef}
            className="h-0 w-full pointer-events-none"
            style={{
              position: 'absolute',
              // Place sentinel just outside the sticky edge to detect stickiness
              [position]: '-1px',
            }}
            aria-hidden="true"
          />
        )}
        
        {/* 메인 컨테이너 */}
        <div
          ref={combinedRef}
          className={cn(
            baseClasses,
            detectSticky && isSticky && stickyClasses
          )}
          style={stickyPositionStyle}
          {...props}
        >
          {children}
        </div>
      </>
    );
  }
);

StickyContainer.displayName = 'StickyContainer';

// 편의를 위한 프리셋 컴포넌트들
export const StickyHeader = forwardRef<HTMLDivElement, Omit<StickyContainerProps, 'position'>>(
  (props, ref) => (
    <StickyContainer
      ref={ref}
      position="top"
      detectSticky
      animationType="slide"
      animationDuration="duration-300"
      activeClassName="border-b border-primary-200/20 bg-gradient-to-r from-white via-white to-gray-50/50"
      {...props}
    />
  )
);

StickyHeader.displayName = 'StickyHeader';

export const StickyFooter = forwardRef<HTMLDivElement, Omit<StickyContainerProps, 'position'>>(
  (props, ref) => (
    <StickyContainer
      ref={ref}
      position="bottom"
      detectSticky
      animationType="slide"
      animationDuration="duration-300"
      activeClassName="border-t border-primary-200/20 bg-gradient-to-r from-white via-white to-gray-50/50"
      {...props}
    />
  )
);

StickyFooter.displayName = 'StickyFooter';
