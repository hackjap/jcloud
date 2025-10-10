import * as React from "react";
import { cn } from "./utils";

export interface FilterButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  disabled?: boolean;
  active?: boolean;
  /**
   * variant
   * - "select": 옵션 선택형(기본) — 활성 시 테두리 색상 강조
   * - "toggle": 양자택일 토글 — 클릭/활성 시 테두리 색상 변경 없음
   */
  variant?: "select" | "toggle";
}

/**
 * FilterButton - Context Hub 디자인 시스템에 맞는 필터 버튼 컴포넌트
 * 
 * 사용 목적:
 * - 데이터 필터링 및 정렬
 * - 중성적이고 기능적인 느낌
 * - Projects, Tags, Sort, View Mode 등
 * 
 * 디자인 특성:
 * - 색상: 그레이 outline (#d1d5db) → 호버: (#9ca3af) → 활성: (#10b981)
 * - 기본 전환 시간: 150ms (최소한)
 * - 호버: 실용적인 테두리/배경 변경
 * - 포커스: Context Hub 브랜드 색상 (emerald)
 * - 아이콘 변화 없음 (안정성)
 * - 시머 효과 없음 (단순함)
 * - 그림자 최소화 (깔끔함)
 * 
 * 아키텍처:
 * - 완전 자립적 컴포넌트 (Fully Self-contained)
 * - 전역 CSS 의존성 Zero (React state + 인라인 스타일 활용)
 * - 어떤 CSS 우선순위도 우회하는 확실한 렌더링
 * - 전역 환경에 관계없이 동일한 동작 보장
 * - 재사용성 극대화 (다른 프로젝트에서도 독립 작동)
 */
const FilterButton = React.forwardRef<HTMLButtonElement, FilterButtonProps>(
  ({ className, children, disabled, active, variant = "select", ...props }, ref) => {
    // 상태별 인라인 스타일로 전역 CSS 완전 무시
    const [isHovered, setIsHovered] = React.useState(false);
    const [isFocused, setIsFocused] = React.useState(false);

    const getDynamicStyles = (): React.CSSProperties => {
      let borderColor = '#d1d5db'; // 기본 테두리
      let backgroundColor = 'transparent';
      let boxShadow = 'none';

      // toggle 버튼은 테두리 색상을 절대 변경하지 않음
      if (variant === 'toggle') {
        if (active) {
          backgroundColor = 'rgba(16, 185, 129, 0.1)'; // 미묘한 배경만 변경
        } else if (isHovered && !disabled) {
          backgroundColor = 'rgba(249, 250, 251, 0.5)'; // 호버 시 배경만 변경
        }
        // 테두리는 항상 기본 색상 유지
      } else {
        // select 버튼은 기존 로직 유지
        if (active) {
          borderColor = '#10b981'; // 활성 상태: Context Hub 브랜드 색상
          backgroundColor = 'rgba(16, 185, 129, 0.1)'; // 미묘한 배경
        } else if (isFocused) {
          borderColor = '#10b981'; // 포커스: Context Hub 브랜드 색상
          boxShadow = '0 0 0 2px rgba(16, 185, 129, 0.2)'; // 포커스 ring
        } else if (isHovered && !disabled) {
          borderColor = '#9ca3af'; // 호버: 진한 회색
          backgroundColor = 'rgba(249, 250, 251, 0.5)'; // 미묘한 배경
        }
      }

      return {
        border: `1px solid ${borderColor}`,
        outline: 'none',
        boxShadow,
        backgroundColor,
        transition: 'all 150ms ease-in-out',
      };
    };

    return (
      <button
        ref={ref}
        disabled={disabled}
        style={getDynamicStyles()}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        className={cn(
          // 기본 레이아웃 스타일
          "inline-flex items-center justify-center gap-2",
          "h-8 px-3 text-sm font-medium",
          "rounded-lg",
          
          // Context Hub 필터 버튼 텍스트 색상
          active ? "text-emerald-700" : "text-gray-600",
          isHovered && !disabled && !active && "text-gray-700",
          
          // 비활성 상태
          disabled && [
            "opacity-50",
            "cursor-not-allowed"
          ],
          
          className
        )}
        {...props}
      >
        {children}
      </button>
    );
  }
);

FilterButton.displayName = "FilterButton";

export { FilterButton };
