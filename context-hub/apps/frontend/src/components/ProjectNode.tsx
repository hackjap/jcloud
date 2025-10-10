import { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Handle, Position, NodeProps } from 'reactflow';
import { 
  FolderOpen, 
  Users, 
  ChevronDown, 
  ChevronUp, 
  FolderClosed,
  Layers,
  Clock,
  Maximize2,
  Minimize2,
  Calendar
} from 'lucide-react';
import { useSmartTooltip } from '../hooks/useSmartTooltip';

interface ProjectNodeData {
  label: string;
  description?: string;
  team?: string;
  contextCount: number;
  updatedAt?: string;
  projectId: string;
  projectColor?: string;
  isCollapsed?: boolean;
  isHighlighted?: boolean;
  isSelected?: boolean;
  isDimmed?: boolean;
  zoomLevel?: number;
  onToggleCollapse?: (projectId: string) => void;
  onDoubleClick?: (projectId: string) => void;
  portalContainer?: HTMLElement | null;
}

// Snappier hide while still preventing flicker when moving between node and tooltip
const HIDE_DELAY_MS = 120;
const TOOLTIP_HIDE_DELAY_MS = 120;

export function ProjectNode({ data, selected }: NodeProps<ProjectNodeData>) {
  const [isHovered, setIsHovered] = useState(false);
  const [isTooltipHovered, setIsTooltipHovered] = useState(false);
  const nodeRef = useRef<HTMLDivElement>(null);
  const hoverTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const cancelHide = () => {
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
      hoverTimeoutRef.current = null;
    }
  };

  const scheduleHide = (delay: number) => {
    cancelHide();
    hoverTimeoutRef.current = setTimeout(() => {
      setIsHovered(false);
      setIsTooltipHovered(false);
      hoverTimeoutRef.current = null;
    }, delay);
  };

  const showTooltip = (isHovered || isTooltipHovered);
  const tooltipPosition = useSmartTooltip(nodeRef, showTooltip);

  const handleMouseEnter = () => {
    cancelHide();
    setIsHovered(true);
  };

  const handleMouseLeave = () => {
    scheduleHide(HIDE_DELAY_MS);
  };

  const handleTooltipEnter = () => {
    cancelHide();
    setIsTooltipHovered(true);
  };

  const handleTooltipLeave = () => {
    scheduleHide(TOOLTIP_HIDE_DELAY_MS);
  };

  // 단일 클릭으로 접기/펼치기 처리
  const handleClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    
    // 단일 클릭으로 바로 접기/펼치기 실행
    if (data.onToggleCollapse) {
      data.onToggleCollapse(data.projectId);
    }
    if (data.onDoubleClick) {
      data.onDoubleClick(data.projectId);
    }
    
  }, [data]);

  useEffect(() => {
    return () => {
      cancelHide();
    };
  }, []);

  const {
    label,
    description,
    team,
    contextCount,
    updatedAt,
    projectColor = '#4f46e5',
    isCollapsed = false,
    isHighlighted = false,
    isSelected = false,
    isDimmed = false,
    zoomLevel = 1,
    portalContainer,
  } = data;

  // 줌 레벨에 따른 사이즈 조정 (원형으로 변경하여 더 작게)
  const getNodeSize = () => {
    if (zoomLevel < 0.5) {
      return { size: '60px', compact: true };
    } else if (zoomLevel < 0.8) {
      return { size: '80px', compact: true };
    } else {
      return { size: '100px', compact: false };
    }
  };

  const nodeSize = getNodeSize();

  const nodeStyle = {
    width: nodeSize.size,
    height: nodeSize.size,
    borderRadius: nodeSize.compact ? '50%' : '24px', // 컴팩트할 때는 원형, 일반일 때는 둥근 사각형
    background: `linear-gradient(135deg, ${projectColor} 0%, ${adjustColor(projectColor, -15)} 60%, ${adjustColor(projectColor, -30)} 100%)`,
    border: `3px solid ${isSelected ? '#ffffff' : 'rgba(255, 255, 255, 0.3)'}`,
    display: 'flex',
    flexDirection: 'column' as const,
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    userSelect: 'none' as const,
    position: 'relative' as const,
    padding: nodeSize.compact ? '6px' : '12px',
    opacity: isDimmed ? 0.5 : 1,
    backdropFilter: 'blur(8px)',
    zIndex: isSelected ? 999 : isHighlighted ? 998 : isHovered ? 996 : 'auto',
    filter: isHighlighted
      ? 'brightness(1.15) saturate(1.3) drop-shadow(0 0 20px rgba(5,150,105,0.4))'
      : isDimmed
        ? 'grayscale(0.7) blur(0.5px)'
        : 'drop-shadow(0 4px 20px rgba(0,0,0,0.15))',
    transform: isSelected
      ? 'scale(1.12) rotate(2deg)'
      : isHighlighted
        ? 'scale(1.08) rotate(-1deg)'
        : isHovered
          ? 'scale(1.05) rotate(0.5deg)'
          : 'scale(1) rotate(0deg)',
    transition: 'all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)',
    boxShadow: isSelected
      ? `0 20px 50px rgba(5,150,105,0.4), 0 0 0 4px rgba(255,255,255,0.9), 0 0 30px rgba(5,150,105,0.3)`
      : isHighlighted
        ? `0 16px 40px rgba(5,150,105,0.3), 0 0 0 2px rgba(255,255,255,0.8), 0 0 20px rgba(5,150,105,0.2)`
        : isHovered
          ? `0 12px 35px rgba(5,150,105,0.25), 0 0 15px rgba(5,150,105,0.15)`
          : `0 8px 30px rgba(5,150,105,0.15), 0 4px 15px rgba(0,0,0,0.1)`,
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('ko-KR', { month: 'short', day: 'numeric' });
  };

  return (
    <div
      className="relative"
      ref={nodeRef}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onClick={handleClick}
    >
      {/* Connection Handles */}
      <Handle
        type="target"
        position={Position.Top}
        className="opacity-0"
        style={{
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          border: 'none',
          background: 'transparent',
          width: '12px',
          height: '12px',
        }}
      />
      <Handle
        type="source"
        position={Position.Bottom}
        className="opacity-0"
        style={{
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          border: 'none',
          background: 'transparent',
          width: '12px',
          height: '12px',
        }}
      />

      {/* Main Project Card - 원형 디자인 */}
      <div style={nodeStyle}>
        {/* 중앙 아이콘 및 기본 정보 */}
        <div className="flex flex-col items-center justify-center h-full w-full">
          {/* 폴더 아이콘 */}
          <div className="flex items-center justify-center mb-1">
            {isCollapsed ? (
              <FolderClosed className={`text-white/90 drop-shadow-md ${nodeSize.compact ? 'w-5 h-5' : 'w-6 h-6'}`} />
            ) : (
              <FolderOpen className={`text-white/90 drop-shadow-md ${nodeSize.compact ? 'w-5 h-5' : 'w-6 h-6'}`} />
            )}
          </div>

          {/* 프로젝트 이름 (compact 모드가 아닐 때만) */}
          {!nodeSize.compact && (
            <div className="text-white font-bold text-center leading-tight drop-shadow-md">
              <div className="text-xs truncate max-w-full px-1">
                {label.length > 8 ? `${label.substring(0, 8)}...` : label}
              </div>
            </div>
          )}

          {/* Context Count Badge - 우하단에 배치 (Context Hub 스타일) */}
          <div className={`absolute -bottom-2 -right-2 ${
            nodeSize.compact ? 'w-6 h-6' : 'w-8 h-8'
          } bg-gradient-to-r from-emerald-500 to-emerald-600 backdrop-blur-sm rounded-full flex items-center justify-center shadow-[0_4px_15px_rgba(5,150,105,0.4)] border-2 border-white/90 hover:scale-110 transition-all duration-300`}>
            <span className={`text-white font-bold drop-shadow-md ${
              nodeSize.compact ? 'text-xs' : 'text-sm'
            }`}>{contextCount}</span>
          </div>
        </div>

        {/* Status Indicator - 좌상단에 배치 (Context Hub 스타일) */}
        <div 
          className={`absolute -top-2 -left-2 ${
            nodeSize.compact ? 'w-5 h-5' : 'w-6 h-6'
          } rounded-full border-2 border-white/90 shadow-[0_4px_15px_rgba(0,0,0,0.2)] transition-all duration-300 flex items-center justify-center backdrop-blur-sm hover:scale-110 ${
            isCollapsed 
              ? 'bg-gradient-to-r from-amber-500 to-orange-500' 
              : 'bg-gradient-to-r from-emerald-500 to-emerald-600'
          }`}
          title={isCollapsed ? "클릭하여 펼치기" : "클릭하여 접기"}
        >
          {isCollapsed ? (
            <ChevronDown className={`text-white drop-shadow-sm ${
              nodeSize.compact ? 'w-2.5 h-2.5' : 'w-3 h-3'
            }`} />
          ) : (
            <ChevronUp className={`text-white drop-shadow-sm ${
              nodeSize.compact ? 'w-2.5 h-2.5' : 'w-3 h-3'
            }`} />
          )}
        </div>
      </div>

      {/* Enhanced Project Info Tooltip */}
      {showTooltip &&
        createPortal(
          <div
            className={`${tooltipPosition.classes} pointer-events-auto`}
            onMouseEnter={handleTooltipEnter}
            onMouseLeave={handleTooltipLeave}
            style={{
              zIndex: portalContainer ? 99999 : 9999, // 전체화면 모드에서는 더 높은 z-index
              position: 'fixed',
              ...tooltipPosition.style,
            }}
          >
            <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md p-4 rounded-2xl shadow-2xl border border-slate-200/50 dark:border-slate-700/50 min-w-[280px] max-w-[320px]">
              {/* Header */}
              <div className="flex items-center gap-3 mb-3">
                <div 
                  className="w-4 h-4 rounded-full shadow-md"
                  style={{ backgroundColor: projectColor }}
                />
                <div className="font-bold text-slate-900 dark:text-slate-100 text-lg">
                  {label}
                </div>
                <div className={`px-2 py-1 rounded-full text-xs font-medium ${
                  isCollapsed 
                    ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/20 dark:text-orange-400'
                    : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400'
                }`}>
                  {isCollapsed ? '접힘' : '펼쳐짐'}
                </div>
              </div>

              {/* Description */}
              {description && (
                <div className="text-slate-600 dark:text-slate-300 text-sm mb-4 leading-relaxed">
                  {description}
                </div>
              )}

              {/* Stats Grid */}
              <div className="grid grid-cols-2 gap-3 mb-3">
                {team && (
                  <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-800 px-3 py-2 rounded-xl">
                    <Users className="w-4 h-4 text-blue-600" />
                    <span className="font-medium text-slate-700 dark:text-slate-300 text-sm">
                      {team}
                    </span>
                  </div>
                )}
                <div className="flex items-center gap-2 bg-emerald-50 dark:bg-emerald-900/20 px-3 py-2 rounded-xl">
                  <Layers className="w-4 h-4 text-emerald-600" />
                  <span className="font-medium text-emerald-700 dark:text-emerald-400 text-sm">
                    {contextCount} 컨텍스트
                  </span>
                </div>
              </div>

              {/* Last Updated */}
              <div className="flex items-center justify-center">
                <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 text-xs">
                  <Calendar className="w-3 h-3" />
                  {updatedAt ? formatDate(updatedAt) : '최근 업데이트'}
                </div>
              </div>
              
              {/* Click instruction */}
              <div className="text-center mt-2 text-xs text-slate-400 dark:text-slate-500">
                클릭하여 {isCollapsed ? '펼치기' : '접기'}
              </div>

              {/* Tooltip Arrow */}
              <div className={tooltipPosition.arrowClasses}>
                <div className="w-4 h-4 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rotate-45 border border-slate-200/50 dark:border-slate-700/50"></div>
              </div>
            </div>
          </div>,
          portalContainer || document.body
        )}

      {/* Enhanced Selection Ring - Context Hub 스타일 */}
      {(selected || isSelected || isHighlighted) && (
        <div
          className="absolute inset-0 pointer-events-none animate-pulse"
          style={{
            width: nodeSize.size,
            height: nodeSize.size,
            borderRadius: nodeSize.compact ? '50%' : '24px',
            background: 'transparent',
            border: isSelected
              ? '4px solid rgba(255,255,255,0.9)'
              : isHighlighted
                ? '3px solid rgba(255,255,255,0.7)'
                : '2px solid rgba(255,255,255,0.5)',
            boxShadow: isSelected
              ? '0 0 40px rgba(5,150,105,0.6), inset 0 0 20px rgba(255,255,255,0.2)'
              : isHighlighted
                ? '0 0 30px rgba(5,150,105,0.4), inset 0 0 15px rgba(255,255,255,0.15)'
                : '0 0 20px rgba(5,150,105,0.3), inset 0 0 10px rgba(255,255,255,0.1)',
            filter: 'blur(0.5px)',
          }}
        />
      )}

    </div>
  );
}

// 색상 조정 유틸리티
function adjustColor(color: string, amount: number): string {
  // HSL 색상 문자열을 파싱하고 명도 조정
  const hslMatch = color.match(/hsl\((\d+)deg\s+(\d+)%\s+(\d+)%\)/);
  if (hslMatch) {
    const [, h, s, l] = hslMatch;
    const newL = Math.max(0, Math.min(100, parseInt(l) + amount));
    return `hsl(${h}deg ${s}% ${newL}%)`;
  }
  
  // 헥스 색상 처리
  if (color.startsWith('#')) {
    const hex = color.slice(1);
    const num = parseInt(hex, 16);
    const r = Math.max(0, Math.min(255, (num >> 16) + amount));
    const g = Math.max(0, Math.min(255, ((num >> 8) & 0x00FF) + amount));
    const b = Math.max(0, Math.min(255, (num & 0x0000FF) + amount));
    return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
  }
  
  return color;
}