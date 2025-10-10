import React from 'react';
import { Button } from './button';
import { LucideIcon } from 'lucide-react';
import { cn } from '../../lib/utils';

// 애니메이션 타입 정의
type IconAnimationType = 'rotate-90' | 'rotate-12' | 'scale' | 'pulse' | 'none';
type HoverTransform = 'scale-rotate' | 'scale-only' | 'rotate-only' | 'none';
type ColorVariant = 'emerald' | 'blue' | 'purple' | 'gray' | 'red' | 'custom';

interface ActionButtonProps {
  onClick: () => void;
  disabled?: boolean;
  children?: React.ReactNode;
  icon?: LucideIcon;
  iconPosition?: 'left' | 'right';
  iconAnimation?: IconAnimationType;
  hoverTransform?: HoverTransform;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'filled' | 'outline' | 'ghost';
  colorVariant?: ColorVariant;
  rounded?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full';
  hideTextOnMobile?: boolean;
  shimmerEffect?: boolean;
  className?: string;
  'aria-label'?: string;
}

/**
 * ActionButton - Context Hub 범용 액션 버튼 컴포넌트
 * 
 * 다양한 액션에 사용할 수 있는 고도로 커스터마이징 가능한 버튼
 * 
 * @features
 * - 다양한 색상 변형 (emerald, blue, purple, gray, red, custom)
 * - 유연한 애니메이션 설정 (아이콘 + 호버 변형)
 * - 다양한 크기와 변형 (filled, outline, ghost)
 * - 선택적 시머 효과
 * - 반응형 텍스트 숨김 옵션
 * - 완전 커스터마이징 가능한 스타일
 * 
 * @usage
 * ```tsx
 * // 기본 에메랄드 액션 버튼 (기존 Add Context 스타일)
 * <ActionButton 
 *   onClick={() => navigate('/upload')}
 *   icon={Plus}
 *   iconAnimation="rotate-90"
 *   colorVariant="emerald"
 *   hideTextOnMobile
 *   aria-label="새 컨텍스트 추가"
 * >
 *   Add Context
 * </ActionButton>
 * 
 * // 블루 outline 버튼
 * <ActionButton 
 *   onClick={handleSave}
 *   icon={Save}
 *   variant="outline"
 *   colorVariant="blue"
 *   iconAnimation="scale"
 *   hoverTransform="scale-only"
 * >
 *   Save Draft
 * </ActionButton>
 * ```
 */
export function ActionButton({ 
  onClick, 
  disabled = false, 
  children, 
  icon: Icon,
  iconPosition = 'left',
  iconAnimation = 'rotate-12',
  hoverTransform = 'scale-rotate',
  size = 'md',
  variant = 'filled',
  colorVariant = 'emerald',
  rounded = 'xl',
  hideTextOnMobile = false,
  shimmerEffect = true,
  className,
  'aria-label': ariaLabel,
  ...props 
}: ActionButtonProps) {
  
  // 크기별 스타일 정의
  const sizeStyles = {
    xs: 'h-6 px-2 text-xs',
    sm: 'h-8 px-3 text-sm',
    md: 'h-8 px-4 text-sm',
    lg: 'h-10 px-6 text-base',
    xl: 'h-12 px-8 py-4 text-lg'
  };

  // 둥근 모서리 스타일
  const roundedStyles = {
    sm: 'rounded-sm',
    md: 'rounded-md',
    lg: 'rounded-lg',
    xl: 'rounded-xl',
    '2xl': 'rounded-2xl',
    full: 'rounded-full'
  };

  // 아이콘 크기 정의
  const iconSizes = {
    xs: 'w-3 h-3',
    sm: 'w-4 h-4',
    md: 'w-4 h-4', 
    lg: 'w-5 h-5',
    xl: 'w-6 h-6'
  };

  // 색상 변형별 스타일
  const colorStyles = {
    emerald: {
      filled: `bg-gradient-to-r from-emerald-600 via-emerald-600 to-emerald-700
               hover:from-emerald-700 hover:via-emerald-700 hover:to-emerald-800
               text-white border border-emerald-500/20
               shadow-[0_4px_20px_rgba(5,150,105,0.25)]
               hover:shadow-[0_6px_25px_rgba(5,150,105,0.35)]`,
      outline: `border-2 border-emerald-600 hover:border-emerald-700
                text-emerald-700 hover:text-emerald-800 hover:bg-emerald-50
                shadow-[0_2px_8px_rgba(5,150,105,0.15)]
                hover:shadow-[0_4px_12px_rgba(5,150,105,0.25)]`,
      ghost: `text-emerald-700 hover:text-emerald-800 hover:bg-emerald-50
              border border-transparent hover:border-emerald-200`
    },
    blue: {
      filled: `bg-gradient-to-r from-blue-600 via-blue-600 to-blue-700
               hover:from-blue-700 hover:via-blue-700 hover:to-blue-800
               text-white border border-blue-500/20
               shadow-[0_4px_20px_rgba(37,99,235,0.25)]
               hover:shadow-[0_6px_25px_rgba(37,99,235,0.35)]`,
      outline: `border-2 border-blue-600 hover:border-blue-700
                text-blue-700 hover:text-blue-800 hover:bg-blue-50
                shadow-[0_2px_8px_rgba(37,99,235,0.15)]
                hover:shadow-[0_4px_12px_rgba(37,99,235,0.25)]`,
      ghost: `text-blue-700 hover:text-blue-800 hover:bg-blue-50
              border border-transparent hover:border-blue-200`
    },
    purple: {
      filled: `bg-gradient-to-r from-purple-600 via-purple-600 to-purple-700
               hover:from-purple-700 hover:via-purple-700 hover:to-purple-800
               text-white border border-purple-500/20
               shadow-[0_4px_20px_rgba(147,51,234,0.25)]
               hover:shadow-[0_6px_25px_rgba(147,51,234,0.35)]`,
      outline: `border-2 border-purple-600 hover:border-purple-700
                text-purple-700 hover:text-purple-800 hover:bg-purple-50
                shadow-[0_2px_8px_rgba(147,51,234,0.15)]
                hover:shadow-[0_4px_12px_rgba(147,51,234,0.25)]`,
      ghost: `text-purple-700 hover:text-purple-800 hover:bg-purple-50
              border border-transparent hover:border-purple-200`
    },
    gray: {
      filled: `bg-gradient-to-r from-gray-600 via-gray-600 to-gray-700
               hover:from-gray-700 hover:via-gray-700 hover:to-gray-800
               text-white border border-gray-500/20
               shadow-[0_4px_20px_rgba(75,85,99,0.25)]
               hover:shadow-[0_6px_25px_rgba(75,85,99,0.35)]`,
      outline: `border-2 border-gray-600 hover:border-gray-700
                text-gray-700 hover:text-gray-800 hover:bg-gray-50
                shadow-[0_2px_8px_rgba(75,85,99,0.15)]
                hover:shadow-[0_4px_12px_rgba(75,85,99,0.25)]`,
      ghost: `text-gray-700 hover:text-gray-800 hover:bg-gray-50
              border border-transparent hover:border-gray-200`
    },
    red: {
      filled: `bg-gradient-to-r from-red-600 via-red-600 to-red-700
               hover:from-red-700 hover:via-red-700 hover:to-red-800
               text-white border border-red-500/20
               shadow-[0_4px_20px_rgba(220,38,38,0.25)]
               hover:shadow-[0_6px_25px_rgba(220,38,38,0.35)]`,
      outline: `border-2 border-red-600 hover:border-red-700
                text-red-700 hover:text-red-800 hover:bg-red-50
                shadow-[0_2px_8px_rgba(220,38,38,0.15)]
                hover:shadow-[0_4px_12px_rgba(220,38,38,0.25)]`,
      ghost: `text-red-700 hover:text-red-800 hover:bg-red-50
              border border-transparent hover:border-red-200`
    },
    custom: {
      filled: '',
      outline: '',
      ghost: ''
    }
  };

  // 아이콘 애니메이션 스타일
  const iconAnimationStyles = {
    'rotate-90': 'group-hover:rotate-90 transition-transform duration-300',
    'rotate-12': 'group-hover:rotate-12 transition-transform duration-300',
    'scale': 'group-hover:scale-110 transition-transform duration-300',
    'pulse': 'group-hover:animate-pulse',
    'none': ''
  };

  // 호버 변형 스타일
  const hoverTransformStyles = {
    'scale-rotate': 'transform hover:scale-[1.02] hover:-rotate-1',
    'scale-only': 'transform hover:scale-[1.02]',
    'rotate-only': 'transform hover:-rotate-1',
    'none': ''
  };

  // 시머 효과 스타일
  const shimmerStyles = shimmerEffect ? `
    before:absolute before:inset-0 
    before:bg-gradient-to-r before:from-transparent before:via-white/20 before:to-transparent
    before:translate-x-[-100%] hover:before:translate-x-[100%]
    before:transition-transform before:duration-700
  ` : '';

  return (
    <Button
      onClick={onClick}
      disabled={disabled}
      className={cn(
        // 기본 스타일
        `group relative overflow-hidden font-semibold
         transition-all duration-300
         disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none`,
        // 크기와 둥근 모서리
        sizeStyles[size],
        roundedStyles[rounded],
        // 색상 변형
        colorVariant !== 'custom' && colorStyles[colorVariant][variant],
        // 호버 변형
        hoverTransformStyles[hoverTransform],
        // 시머 효과
        shimmerStyles,
        className
      )}
      aria-label={ariaLabel}
      {...props}
    >
      <span className="relative z-10 flex items-center gap-2">
        {/* 왼쪽 아이콘 */}
        {Icon && iconPosition === 'left' && (
          <Icon className={cn(
            iconSizes[size],
            iconAnimationStyles[iconAnimation]
          )} />
        )}
        
        {/* 텍스트 - 반응형 숨김 옵션 */}
        {children && (
          <span className={hideTextOnMobile ? 'hidden sm:inline' : undefined}>
            {children}
          </span>
        )}
        
        {/* 오른쪽 아이콘 */}
        {Icon && iconPosition === 'right' && (
          <Icon className={cn(
            iconSizes[size],
            iconAnimationStyles[iconAnimation]
          )} />
        )}
      </span>
    </Button>
  );
}
