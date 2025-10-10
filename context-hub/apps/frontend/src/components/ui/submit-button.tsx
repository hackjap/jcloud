import React from 'react';
import { Loader2, LucideIcon } from 'lucide-react';
import { cn } from '../../lib/utils';

interface SubmitButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /**
   * 버튼이 비활성화되어야 하는지 여부 (유효성 검사 실패 등)
   */
  isDisabled?: boolean;
  
  /**
   * 로딩 상태 여부
   */
  isLoading?: boolean;
  
  /**
   * 로딩 중 표시할 텍스트 (기본값: "처리 중...")
   */
  loadingText?: string;
  
  /**
   * 버튼 아이콘 (선택사항)
   */
  icon?: LucideIcon;
  
  /**
   * 버튼 크기
   */
  size?: 'sm' | 'md' | 'lg';
  
  /**
   * 전체 너비 사용 여부
   */
  fullWidth?: boolean;
  
  /**
   * 버튼 내용
   */
  children: React.ReactNode;
}

export const SubmitButton: React.FC<SubmitButtonProps> = ({
  isDisabled = false,
  isLoading = false,
  loadingText = "처리 중...",
  icon: Icon,
  size = 'md',
  fullWidth = false,
  children,
  className,
  type = 'submit',
  onClick,
  ...props
}) => {
  const disabled = isDisabled || isLoading;

  // 크기별 클래스 정의
  const sizeClasses = {
    sm: 'h-9 px-4 text-sm',
    md: 'h-11 px-6 text-sm',
    lg: 'h-12 px-8 text-base'
  };

  // 기본 클래스 (공통 스타일)
  const baseClasses = cn(
    // 기본 구조
    "group relative overflow-hidden",
    "font-semibold rounded-xl",
    "transition-all duration-300",
    "flex items-center justify-center gap-2",
    "border focus:outline-none focus:ring-2 focus:ring-offset-2",
    
    // 크기 적용
    sizeClasses[size],
    fullWidth && "w-full"
  );

  // 비활성화 상태 스타일 (회색 계열)
  const disabledClasses = cn(
    "bg-gray-300 hover:bg-gray-300 active:bg-gray-300",
    "text-gray-500",
    "border-gray-300/50",
    "shadow-[0_4px_20px_rgba(156,163,175,0.15)]",
    "cursor-not-allowed",
    "focus:ring-gray-300"
  );

  // 활성화 상태 스타일 (Context Hub 에메랄드 계열 - 더 진하고 뚜렷함)
  const enabledClasses = cn(
    // 기본 배경 그라데이션 - 더 어둡고 대비 강함
    "bg-gradient-to-r from-emerald-600 via-emerald-700 to-emerald-800",
    
    // 호버 상태 - 더욱 진한 색상
    "hover:from-emerald-700 hover:via-emerald-800 hover:to-emerald-900",
    
    // 액티브 상태 - 최대 진한 색상
    "active:from-emerald-800 active:via-emerald-900 active:to-emerald-950",
    
    // 텍스트 색상 - 순백색으로 최대 대비
    "text-white font-bold",
    
    // 테두리 - 더 뚜렷하게
    "border-emerald-500/50 hover:border-emerald-400/60 active:border-emerald-300/70",
    
    // 그림자 효과 - 더 강하고 색상 있는 그림자
    "shadow-[0_6px_25px_rgba(5,150,105,0.4)]",
    "hover:shadow-[0_10px_35px_rgba(5,150,105,0.5)]",
    "active:shadow-[0_4px_20px_rgba(5,150,105,0.6)]",
    
    // 변형 효과
    "transform hover:scale-[1.02] active:scale-[0.98]",
    
    // 포커스 링 - 더 뚜렷하게
    "focus:ring-emerald-500 focus:ring-4",
    
    // 빛나는 효과 (호버 시) - 더 강한 효과
    "before:absolute before:inset-0",
    "before:bg-gradient-to-r before:from-transparent before:via-white/25 before:to-transparent",
    "before:translate-x-[-100%] hover:before:translate-x-[100%]",
    "before:transition-transform before:duration-700",
    
    // 추가 내부 글로우 효과
    "after:absolute after:inset-[1px] after:rounded-[calc(0.75rem-1px)]",
    "after:bg-gradient-to-r after:from-emerald-500/20 after:via-transparent after:to-emerald-500/20",
    "after:opacity-0 hover:after:opacity-100 after:transition-opacity after:duration-300"
  );

  const finalClasses = cn(
    baseClasses,
    disabled ? disabledClasses : enabledClasses,
    className
  );

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (disabled) {
      e.preventDefault();
      return;
    }
    onClick?.(e);
  };

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={handleClick}
      className={finalClasses}
      aria-disabled={disabled}
      {...props}
    >
      <span className="relative z-10 flex items-center justify-center gap-2">
        {isLoading ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            {loadingText}
          </>
        ) : (
          <>
            {Icon && (
              <Icon className="w-4 h-4 group-hover:rotate-12 group-active:rotate-6 transition-transform duration-300" />
            )}
            {children}
          </>
        )}
      </span>
    </button>
  );
};

export default SubmitButton;
