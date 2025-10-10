import React from 'react';
import { LucideIcon } from 'lucide-react';
import { cn } from '../../lib/utils';

// 애니메이션 타입 정의
type IconAnimationType = 'rotate-90' | 'rotate-12' | 'scale' | 'pulse' | 'wave' | 'none';
type HoverTransform = 'scale' | 'lift' | 'none';
type ColorTheme = 'indigo-purple' | 'blue-cyan' | 'emerald-teal' | 'orange-red' | 'gray-slate' | 'custom';
type Variant = 'soft' | 'outline' | 'ghost' | 'filled';

interface GuideButtonProps {
  onClick: () => void;
  disabled?: boolean;
  children?: React.ReactNode;
  icon?: LucideIcon;
  iconPosition?: 'left' | 'right';
  iconAnimation?: IconAnimationType;
  hoverTransform?: HoverTransform;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  variant?: Variant;
  colorTheme?: ColorTheme;
  rounded?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full';
  shimmerEffect?: boolean;
  backdropBlur?: boolean;
  hideTextOnMobile?: boolean;
  className?: string;
  'aria-label'?: string;
}

/**
 * GuideButton - Context Hub 범용 가이드 버튼 컴포넌트
 * 
 * 친근한 안내, 도움, 가이드 기능을 위한 고도로 커스터마이징 가능한 버튼
 * 
 * @features
 * - 다양한 색상 테마 (indigo-purple, blue-cyan, emerald-teal 등)
 * - 유연한 애니메이션 설정 (아이콘 + 호버 변형)
 * - 다양한 변형 (soft, outline, ghost, filled)
 * - 선택적 시머 효과 및 백드롭 블러
 * - 친근한 마법사 도우미 컨셉
 * - 완전 커스터마이징 가능한 스타일
 * 
 * @usage
 * ```tsx
 * // 기본 인디고-퍼플 가이드 버튼 (기존 MCP 설정 스타일)
 * <GuideButton 
 *   onClick={() => setShowMcpInitWizard(true)}
 *   icon={Wand2}
 *   iconAnimation="rotate-12"
 *   colorTheme="indigo-purple"
 *   variant="soft"
 *   aria-label="MCP 초기 설정 가이드 시작하기"
 * >
 *   MCP 초기 설정하기
 * </GuideButton>
 * 
 * // 블루-사이안 outline 도움말 버튼
 * <GuideButton 
 *   onClick={openHelpDialog}
 *   icon={HelpCircle}
 *   variant="outline"
 *   colorTheme="blue-cyan"
 *   iconAnimation="pulse"
 *   hoverTransform="lift"
 *   size="sm"
 * >
 *   도움말
 * </GuideButton>
 * ```
 */
export function GuideButton({ 
  onClick, 
  disabled = false, 
  children, 
  icon: Icon,
  iconPosition = 'left',
  iconAnimation = 'rotate-12',
  hoverTransform = 'scale',
  size = 'md',
  variant = 'soft',
  colorTheme = 'indigo-purple',
  rounded = 'xl',
  shimmerEffect = true,
  backdropBlur = true,
  hideTextOnMobile = false,
  className,
  'aria-label': ariaLabel,
  ...props 
}: GuideButtonProps) {
  
  // 크기별 스타일 정의
  const sizeStyles = {
    xs: 'px-2 py-1.5 text-xs gap-1.5',
    sm: 'px-3 py-2 text-xs gap-2',
    md: 'px-4 py-2.5 text-sm gap-2',
    lg: 'px-6 py-3 text-base gap-2.5',
    xl: 'px-8 py-4 text-lg gap-3'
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
    sm: 'w-3.5 h-3.5',
    md: 'w-4 h-4', 
    lg: 'w-5 h-5',
    xl: 'w-6 h-6'
  };

  // 색상 테마별 스타일
  const colorThemeStyles = {
    'indigo-purple': {
      soft: `bg-gradient-to-r from-blue-100 via-indigo-100 to-purple-100
             hover:from-blue-150 hover:via-indigo-150 hover:to-purple-150
             border border-indigo-300/80 hover:border-indigo-400
             text-indigo-800 hover:text-indigo-900
             shadow-[0_3px_12px_rgba(99,102,241,0.2)]
             hover:shadow-[0_4px_16px_rgba(99,102,241,0.3)]`,
      outline: `border-2 border-indigo-500 hover:border-indigo-600
                text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50
                shadow-[0_2px_8px_rgba(99,102,241,0.15)]
                hover:shadow-[0_4px_12px_rgba(99,102,241,0.25)]`,
      ghost: `text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50
              border border-transparent hover:border-indigo-200`,
      filled: `bg-gradient-to-r from-indigo-600 to-purple-600
               hover:from-indigo-700 hover:to-purple-700
               text-white border border-indigo-500/20
               shadow-[0_3px_12px_rgba(99,102,241,0.3)]
               hover:shadow-[0_4px_16px_rgba(99,102,241,0.4)]`
    },
    'blue-cyan': {
      soft: `bg-gradient-to-r from-blue-100 via-sky-100 to-cyan-100
             hover:from-blue-150 hover:via-sky-150 hover:to-cyan-150
             border border-sky-300/80 hover:border-sky-400
             text-sky-800 hover:text-sky-900
             shadow-[0_3px_12px_rgba(14,165,233,0.2)]
             hover:shadow-[0_4px_16px_rgba(14,165,233,0.3)]`,
      outline: `border-2 border-sky-500 hover:border-sky-600
                text-sky-600 hover:text-sky-700 hover:bg-sky-50
                shadow-[0_2px_8px_rgba(14,165,233,0.15)]
                hover:shadow-[0_4px_12px_rgba(14,165,233,0.25)]`,
      ghost: `text-sky-600 hover:text-sky-700 hover:bg-sky-50
              border border-transparent hover:border-sky-200`,
      filled: `bg-gradient-to-r from-blue-600 to-cyan-600
               hover:from-blue-700 hover:to-cyan-700
               text-white border border-sky-500/20
               shadow-[0_3px_12px_rgba(14,165,233,0.3)]
               hover:shadow-[0_4px_16px_rgba(14,165,233,0.4)]`
    },
    'emerald-teal': {
      soft: `bg-gradient-to-r from-emerald-100 via-teal-100 to-green-100
             hover:from-emerald-150 hover:via-teal-150 hover:to-green-150
             border border-teal-300/80 hover:border-teal-400
             text-teal-800 hover:text-teal-900
             shadow-[0_3px_12px_rgba(20,184,166,0.2)]
             hover:shadow-[0_4px_16px_rgba(20,184,166,0.3)]`,
      outline: `border-2 border-teal-500 hover:border-teal-600
                text-teal-600 hover:text-teal-700 hover:bg-teal-50
                shadow-[0_2px_8px_rgba(20,184,166,0.15)]
                hover:shadow-[0_4px_12px_rgba(20,184,166,0.25)]`,
      ghost: `text-teal-600 hover:text-teal-700 hover:bg-teal-50
              border border-transparent hover:border-teal-200`,
      filled: `bg-gradient-to-r from-emerald-600 to-teal-600
               hover:from-emerald-700 hover:to-teal-700
               text-white border border-teal-500/20
               shadow-[0_3px_12px_rgba(20,184,166,0.3)]
               hover:shadow-[0_4px_16px_rgba(20,184,166,0.4)]`
    },
    'orange-red': {
      soft: `bg-gradient-to-r from-orange-100 via-red-100 to-pink-100
             hover:from-orange-150 hover:via-red-150 hover:to-pink-150
             border border-red-300/80 hover:border-red-400
             text-red-800 hover:text-red-900
             shadow-[0_3px_12px_rgba(239,68,68,0.2)]
             hover:shadow-[0_4px_16px_rgba(239,68,68,0.3)]`,
      outline: `border-2 border-red-500 hover:border-red-600
                text-red-600 hover:text-red-700 hover:bg-red-50
                shadow-[0_2px_8px_rgba(239,68,68,0.15)]
                hover:shadow-[0_4px_12px_rgba(239,68,68,0.25)]`,
      ghost: `text-red-600 hover:text-red-700 hover:bg-red-50
              border border-transparent hover:border-red-200`,
      filled: `bg-gradient-to-r from-orange-600 to-red-600
               hover:from-orange-700 hover:to-red-700
               text-white border border-red-500/20
               shadow-[0_3px_12px_rgba(239,68,68,0.3)]
               hover:shadow-[0_4px_16px_rgba(239,68,68,0.4)]`
    },
    'gray-slate': {
      soft: `bg-gradient-to-r from-gray-100 via-slate-100 to-zinc-100
             hover:from-gray-150 hover:via-slate-150 hover:to-zinc-150
             border border-slate-300/80 hover:border-slate-400
             text-slate-800 hover:text-slate-900
             shadow-[0_3px_12px_rgba(71,85,105,0.2)]
             hover:shadow-[0_4px_16px_rgba(71,85,105,0.3)]`,
      outline: `border-2 border-slate-500 hover:border-slate-600
                text-slate-600 hover:text-slate-700 hover:bg-slate-50
                shadow-[0_2px_8px_rgba(71,85,105,0.15)]
                hover:shadow-[0_4px_12px_rgba(71,85,105,0.25)]`,
      ghost: `text-slate-600 hover:text-slate-700 hover:bg-slate-50
              border border-transparent hover:border-slate-200`,
      filled: `bg-gradient-to-r from-gray-600 to-slate-600
               hover:from-gray-700 hover:to-slate-700
               text-white border border-slate-500/20
               shadow-[0_3px_12px_rgba(71,85,105,0.3)]
               hover:shadow-[0_4px_16px_rgba(71,85,105,0.4)]`
    },
    custom: {
      soft: '',
      outline: '',
      ghost: '',
      filled: ''
    }
  };

  // 아이콘 애니메이션 스타일
  const iconAnimationStyles = {
    'rotate-90': 'group-hover:rotate-90 transition-transform duration-300',
    'rotate-12': 'group-hover:rotate-12 transition-transform duration-250',
    'scale': 'group-hover:scale-110 transition-transform duration-250',
    'pulse': 'group-hover:animate-pulse',
    'wave': 'group-hover:animate-bounce',
    'none': ''
  };

  // 호버 변형 스타일
  const hoverTransformStyles = {
    'scale': 'transform hover:scale-[1.02]',
    'lift': 'transform hover:-translate-y-0.5',
    'none': ''
  };

  // 시머 효과 스타일
  const shimmerStyles = shimmerEffect ? `
    before:absolute before:inset-0 
    before:bg-gradient-to-r before:from-transparent before:via-white/40 before:to-transparent
    before:translate-x-[-100%] hover:before:translate-x-[100%]
    before:transition-transform before:duration-600
  ` : '';

  // 백드롭 블러 스타일
  const backdropBlurStyles = backdropBlur ? 'backdrop-blur-sm' : '';

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={cn(
        // 기본 스타일
        `group relative overflow-hidden font-medium
         transition-all duration-250
         disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none
         flex items-center`,
        // 크기와 둥근 모서리
        sizeStyles[size],
        roundedStyles[rounded],
        // 색상 테마
        colorTheme !== 'custom' && colorThemeStyles[colorTheme][variant],
        // 호버 변형
        hoverTransformStyles[hoverTransform],
        // 백드롭 블러
        backdropBlurStyles,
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
    </button>
  );
}
