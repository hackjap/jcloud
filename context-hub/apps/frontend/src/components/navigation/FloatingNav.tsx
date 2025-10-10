import React, { useEffect, useState, useRef, useCallback } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useNavigation, CategoryType } from '../../hooks/useNavigation';
import { FolderOpen, BookOpen, Network, FileText, Settings, Activity, BarChart3, Wand2, RefreshCw, Zap, Building2, Home } from 'lucide-react';
import { McpLogo } from '../icons/McpLogo';
import { shouldHandleNavigationKeyboardEvent } from '../../utils/keyboardUtils';

interface FloatingNavProps {
  className?: string;
}

export function FloatingNav({ className = '' }: FloatingNavProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { navigationState, getCurrentCategoryConfig } = useNavigation();
  const [isVisible, setIsVisible] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  
  const currentConfig = getCurrentCategoryConfig();

  // 키보드 네비게이션 핸들러
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    // 입력 필드에 포커스가 있으면 전역 키보드 이벤트 무시
    if (!shouldHandleNavigationKeyboardEvent()) return;
    
    if (!isVisible || !currentConfig || currentConfig.items.length <= 1) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex(prev => {
          const nextIndex = prev < currentConfig.items.length - 1 ? prev + 1 : 0;
          setTimeout(() => {
            itemRefs.current[nextIndex]?.focus();
          }, 0);
          return nextIndex;
        });
        break;
      
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex(prev => {
          const nextIndex = prev > 0 ? prev - 1 : currentConfig.items.length - 1;
          setTimeout(() => {
            itemRefs.current[nextIndex]?.focus();
          }, 0);
          return nextIndex;
        });
        break;
      
      case 'Enter':
      case ' ':
        e.preventDefault();
        if (selectedIndex >= 0 && selectedIndex < currentConfig.items.length) {
          navigate(currentConfig.items[selectedIndex].path);
        }
        break;
      
      case 'Escape':
        e.preventDefault();
        setSelectedIndex(-1);
        containerRef.current?.focus();
        break;
    }
  }, [isVisible, currentConfig, selectedIndex, navigate]);

  // 키보드 이벤트 리스너 등록
  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  // 카테고리 변경 시 표시/숨김 제어
  useEffect(() => {
    if (navigationState.currentCategory && currentConfig && currentConfig.items.length >= 1) {
      const timer = setTimeout(() => {
        setIsVisible(true);
        setSelectedIndex(-1);
      }, 300);
      return () => clearTimeout(timer);
    } else {
      setIsVisible(false);
      setSelectedIndex(-1);
    }
  }, [navigationState.currentCategory, currentConfig]);

  // 아이템 참조 배열 초기화
  useEffect(() => {
    if (currentConfig) {
      itemRefs.current = itemRefs.current.slice(0, currentConfig.items.length);
    }
  }, [currentConfig]);

  // 표시할 메뉴가 없으면 렌더링하지 않음
  if (!currentConfig || !isVisible || currentConfig.items.length < 1) {
    return null;
  }

  // 아이콘 컴포넌트 매핑
  const getIconComponent = (iconName: string) => {
    const iconMap: Record<string, React.ComponentType<any>> = {
      FolderOpen,
      BookOpen,
      Network,
      FileText,
      Settings,
      Activity,
      BarChart3,
      Wand2,
      RefreshCw,
      Zap,
      Building2,
      Home,
      McpLogo
    };
    return iconMap[iconName] || FileText;
  };

  return (
    <nav
      ref={containerRef}
      className={`
        fixed z-50
        top-1/2 -translate-y-1/2
        flex flex-col items-center
        ${currentConfig.items.length === 2 ? 'gap-2 py-3 px-2' : currentConfig.items.length === 3 ? 'gap-1.5 py-2.5 px-2' : 'gap-1 py-2 px-2'}
        /* Surface: frosted, elevated */
        bg-white/70 backdrop-blur-sm border border-gray-200/60 rounded-2xl
        shadow-[0_8px_30px_rgba(0,0,0,0.08)]
        min-h-fit
        transition-opacity duration-300
        ${isVisible ? 'opacity-100' : 'opacity-0'}
        ${className}
      `}
      role="navigation"
      aria-label={`${currentConfig.name} 하위 메뉴`}
      tabIndex={0}
      style={{ left: 'var(--floating-nav-left, 32px)' }}
    >
      {/* 네비게이션 아이템들 */}
      {currentConfig.items.map((item, index) => {
        const path = location.pathname;
        let isActive = path === item.path;
        // 고정 메뉴 구조에서 활성 상태 감지 로직 개선
        if (currentConfig.id === 'main-content') {
          if (item.path === '/contexts') {
            isActive = path.startsWith('/contexts') || path.startsWith('/context/') || path.startsWith('/upload');
          } else if (item.path === '/graph-view') {
            isActive = path.startsWith('/graph-view');
          } else if (item.path === '/mcp-server') {
            isActive = path.startsWith('/mcp-server');
          }
        }
        const isSelected = selectedIndex === index;
        const IconComponent: any = getIconComponent(item.icon);
        
        return (
          <Link
            key={item.path}
            ref={el => itemRefs.current[index] = el}
            to={item.path}
            className={`
              group relative
              w-12 h-12 rounded-xl
              flex items-center justify-center
              transition-all duration-300
              outline-none
              ${isActive 
                ? 'bg-gradient-to-br from-emerald-50 to-emerald-100 text-emerald-800 shadow-[0_8px_25px_rgba(5,150,105,0.25)] scale-110 border border-emerald-300 ring-2 ring-emerald-400/70'
                : isSelected
                  ? 'bg-white/85 text-emerald-800 scale-105 shadow-[0_3px_12px_rgba(0,0,0,0.1)]'
                  : 'bg-white/70 text-emerald-700 hover:bg-emerald-50/60 hover:text-emerald-800 hover:scale-105 hover:shadow-[0_3px_12px_rgba(0,0,0,0.12)]'
              }
              focus:ring-2 focus:ring-emerald-300/60
            `}
            role="menuitem"
            aria-current={isActive ? 'page' : undefined}
            aria-label={`${item.name}${item.main ? ' (메인 페이지)' : ''}으로 이동`}
            tabIndex={isSelected ? 0 : -1}
            onFocus={() => setSelectedIndex(index)}
            onMouseEnter={() => setSelectedIndex(index)}
            onMouseLeave={() => setSelectedIndex(-1)}
            title={item.name}
          >
            {/* 아이콘: MCP 로고는 커스텀 SVG이므로 공통 props만 적용 */}
            {item.icon === 'McpLogo' ? (
              <IconComponent className={`w-5 h-5 ${isActive ? 'drop-shadow-sm' : ''}`} />
            ) : (
              <IconComponent className={`w-5 h-5 ${isActive ? 'drop-shadow-sm' : ''}`} strokeWidth={2.25} absoluteStrokeWidth />
            )}
            
            {/* 활성 상태 인디케이터: 우측 상단 포인트 강조 */}
            {isActive && (
              <div
                className="absolute -top-1 -right-1 w-4 h-4 rounded-full shadow-[0_2px_8px_rgba(5,150,105,0.35)]"
                aria-hidden
              >
                {/* soft pulse ring (reduced-motion safe) */}
                <div className="absolute inset-0 rounded-full bg-emerald-400/40 motion-safe:animate-ping" />
                {/* solid badge */}
                <div className="absolute inset-0 rounded-full bg-gradient-to-br from-emerald-400 via-emerald-500 to-emerald-600" />
                {/* inner highlight pulse */}
                <div className="absolute left-1 top-1 w-2 h-2 rounded-full bg-white/95 motion-safe:animate-pulse" />
                {/* subtle rim */}
                <div className="absolute inset-0 rounded-full ring-1 ring-white/70" />
              </div>
            )}
            
            {/* 호버 시 툴팁 */}
            <div className={`
              absolute left-full ml-4 top-1/2 -translate-y-1/2
              bg-gray-900/90 backdrop-blur-sm text-white text-sm font-medium
              px-3 py-2 rounded-lg
              whitespace-nowrap
              opacity-0 pointer-events-none
              group-hover:opacity-100
              transition-opacity duration-200
              z-50
              shadow-lg
            `}>
              {item.name}
              <div className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-1 w-2 h-2 bg-gray-900/90 rotate-45" />
            </div>
          </Link>
        );
      })}
      
    </nav>
  );
}
