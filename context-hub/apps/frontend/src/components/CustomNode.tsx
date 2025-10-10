import { useState, useRef, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Handle, Position, NodeProps } from 'reactflow';
import { Activity, Pause, EyeOff } from 'lucide-react';
import { useSmartTooltip } from '../hooks/useSmartTooltip';
import {
  getNodeStyleTheme,
  getNodeStateStyle,
  getNodeActivityStyle,
  NODE_SIZES,
} from '../utils/nodeStyles';

interface CustomNodeData {
  label: string;
  contextType: string;
  description?: string;
  isActive: boolean;
  isCenter?: boolean;
  version?: string;
  updatedAt?: string;
  size?: keyof typeof NODE_SIZES;
  projectId?: string;
  projectName?: string;
  projectColor?: string;
  isHighlighted?: boolean;
  isSelected?: boolean;
  isDimmed?: boolean;
  zoomLevel?: number;
  compactMode?: boolean;
  isUnassigned?: boolean;
  isVisible?: boolean;
  density?: 'high' | 'medium' | 'low';
  lodLevel?: number;
}

// LOD(Level of Detail) 시스템 설정
const LOD_CONFIG = {
  // 줌 레벨별 LOD 레벨 정의
  levels: {
    0: { minZoom: 0, maxZoom: 0.3 }, // 매우 원거리 - 점만 표시
    1: { minZoom: 0.3, maxZoom: 0.6 }, // 원거리 - 아이콘만 표시
    2: { minZoom: 0.6, maxZoom: 1.0 }, // 중거리 - 아이콘 + 짧은 라벨
    3: { minZoom: 1.0, maxZoom: 1.5 }, // 근거리 - 전체 라벨
    4: { minZoom: 1.5, maxZoom: Infinity }, // 매우 근거리 - 전체 정보
  },
  // 밀도별 표시 조정
  density: {
    high: { labelThreshold: 0.8, iconThreshold: 0.4 },
    medium: { labelThreshold: 0.6, iconThreshold: 0.3 },
    low: { labelThreshold: 0.4, iconThreshold: 0.2 },
  },
};

export function CustomNode({ data, selected }: NodeProps<CustomNodeData>) {
  const [isHovered, setIsHovered] = useState(false);
  const [isClicked, setIsClicked] = useState(false);
  const nodeRef = useRef<HTMLDivElement>(null);
  const hoverTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const {
    label,
    contextType = 'default',
    description,
    isActive = true,
    isCenter = false,
    version,
    size = isCenter ? 'center' : 'medium',
    projectName,
    projectColor,
    isHighlighted = false,
    isSelected = false,
    isDimmed = false,
    zoomLevel = 1,
    compactMode = false,
    isUnassigned = false,
    isVisible = true,
    density = 'medium',
    lodLevel = 2,
  } = data;

  // 노드 크기 계산 함수를 컴포넌트 내부로 이동
  const calculateNodeSize = useMemo(
    () => (zoom: number, lod: number) => {
      const baseSize = isCenter ? 120 : isUnassigned ? 40 : 48;

      if (lod === 0) return { width: 8, height: 8 }; // 점
      if (lod === 1) return { width: baseSize * 0.6, height: baseSize * 0.6 };
      if (lod === 2) return { width: baseSize * 0.8, height: baseSize * 0.8 };
      if (lod === 3) return { width: baseSize, height: baseSize };
      return { width: baseSize * 1.2, height: baseSize * 1.2 }; // LOD 4
    },
    [isCenter, isUnassigned]
  );

  // 라벨 투명도 계산 함수를 컴포넌트 내부로 이동
  const calculateLabelOpacity = useMemo(
    () => (zoom: number, shouldShowLabel: boolean) => {
      if (!shouldShowLabel) return 0;

      const minZoom = isUnassigned ? 0.3 : 0.5;
      const maxZoom = isUnassigned ? 1.0 : 1.5;

      if (zoom <= minZoom) return 0;
      if (zoom >= maxZoom) return 1;

      const t = (zoom - minZoom) / (maxZoom - minZoom);
      return Math.pow(t, compactMode ? 1.2 : 0.7);
    },
    [isUnassigned, compactMode]
  );

  // LOD 계산 (메모이제이션으로 성능 최적화)
  const lodInfo = useMemo(() => {
    // 현재 줌 레벨에 따른 LOD 레벨 계산
    let currentLodLevel = 0;
    for (const [level, config] of Object.entries(LOD_CONFIG.levels)) {
      if (zoomLevel >= config.minZoom && zoomLevel < config.maxZoom) {
        currentLodLevel = parseInt(level);
        break;
      }
    }

    const densityConfig = LOD_CONFIG.density[density];
    const shouldShowLabel = zoomLevel >= densityConfig.labelThreshold;

    return {
      level: Math.max(currentLodLevel, lodLevel || 0),
      shouldShowIcon: zoomLevel >= densityConfig.iconThreshold,
      shouldShowLabel,
      shouldShowDetails: zoomLevel >= 1.2,
      nodeSize: calculateNodeSize(zoomLevel, currentLodLevel),
      labelOpacity: calculateLabelOpacity(zoomLevel, shouldShowLabel),
    };
  }, [zoomLevel, density, lodLevel, calculateNodeSize, calculateLabelOpacity]);

  // 라벨 표시 여부 결정
  const shouldShowTitle = useMemo(() => {
    if (!isVisible) return false;
    if (lodInfo.level === 0) return false; // 점 모드에서는 라벨 숨김

    // 강제 표시 조건
    if (isHovered || isHighlighted || isSelected) return true;

    // LOD 기반 표시
    if (lodInfo.level >= 3) return true; // 근거리에서는 항상 표시
    if (lodInfo.level >= 2 && lodInfo.shouldShowLabel) return true;

    return false;
  }, [isVisible, lodInfo, isHovered, isHighlighted, isSelected]);

  const tooltipPosition = useSmartTooltip(nodeRef, isClicked && !isCenter);

  // 컴포넌트 언마운트 시 타이머 정리
  useEffect(() => {
    return () => {
      if (hoverTimeoutRef.current) {
        clearTimeout(hoverTimeoutRef.current);
      }
    };
  }, []);

  const theme = getNodeStyleTheme(contextType);
  const Icon = theme.icon;
  const sizeConfig = NODE_SIZES[size];

  // LOD 레벨별 노드 스타일
  const getNodeStyleByLOD = () => {
    const baseStyle = {
      ...getNodeStateStyle(theme, selected || isSelected, isHovered),
      ...getNodeActivityStyle(isActive),
      position: 'relative' as const,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      cursor: 'pointer',
      userSelect: 'none' as const,
      transition: 'all 0.2s ease-in-out',
      zIndex: isSelected ? 999 : isHighlighted ? 998 : isHovered ? 996 : 'auto',
    };

    // LOD 0: 점 모드
    if (lodInfo.level === 0) {
      return {
        ...baseStyle,
        width: '8px',
        height: '8px',
        borderRadius: '50%',
        backgroundColor: projectColor || theme.border,
        border: 'none',
        opacity: isDimmed ? 0.3 : 0.8,
        transform: isSelected ? 'scale(1.5)' : 'scale(1)',
      };
    }

    // LOD 1-4: 일반 노드
    return {
      ...baseStyle,
      ...lodInfo.nodeSize,
      borderRadius: isCenter ? '16px' : '50%',
      opacity: isDimmed ? 0.3 : isUnassigned ? 0.85 : 1,
      filter: isHighlighted
        ? 'brightness(1.2) saturate(1.2)'
        : isDimmed
          ? 'grayscale(0.5)'
          : isUnassigned
            ? 'grayscale(0.15) brightness(0.95) saturate(0.9)'
            : 'none',
      transform: isSelected
        ? 'scale(1.1)'
        : isHighlighted
          ? 'scale(1.05)'
          : 'scale(1)',
    };
  };

  const nodeStyle = getNodeStyleByLOD();

  // LOD 0 (점 모드)에서는 간단한 점만 렌더링
  if (lodInfo.level === 0) {
    return (
      <div className="relative" ref={nodeRef}>
        <Handle
          type="target"
          position={Position.Top}
          className="opacity-0"
          style={{ background: 'transparent', border: 'none' }}
        />
        <Handle
          type="source"
          position={Position.Bottom}
          className="opacity-0"
          style={{ background: 'transparent', border: 'none' }}
        />
        <div style={nodeStyle} />
      </div>
    );
  }

  // 아이콘 크기 계산
  const getIconSize = () => {
    if (lodInfo.level === 1) return 'w-3 h-3';
    if (lodInfo.level === 2) return 'w-4 h-4';
    if (lodInfo.level === 3) return sizeConfig.iconSize;
    return 'w-6 h-6'; // LOD 4
  };

  return (
    <div className="relative" ref={nodeRef}>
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
          width: '8px',
          height: '8px',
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
          width: '8px',
          height: '8px',
        }}
      />

      {/* Main Node */}
      <div
        style={nodeStyle}
        className={`
          ${isCenter ? 'rounded-xl' : 'rounded-full'}
          backdrop-blur-sm
          ${selected ? 'scale-110' : isHovered ? 'scale-105' : ''}
          transition-all duration-200 ease-in-out
        `}
        onMouseEnter={() => {
          if (hoverTimeoutRef.current) {
            clearTimeout(hoverTimeoutRef.current);
            hoverTimeoutRef.current = null;
          }
          setIsHovered(true);
        }}
        onMouseLeave={() => {
          hoverTimeoutRef.current = setTimeout(() => {
            setIsHovered(false);
          }, 150);
        }}
        onClick={() => setIsClicked(prev => !prev)}
      >
        {/* Node Content - LOD별 다른 렌더링 */}
        {isCenter ? (
          // 중앙 노드 레이아웃
          <div className="flex flex-col items-center justify-center space-y-2">
            {lodInfo.shouldShowIcon && (
              <Icon
                className={`${getIconSize()} ${isActive ? 'opacity-100' : 'opacity-70'}`}
              />
            )}
            {lodInfo.level >= 2 && (
              <span
                className={`font-semibold ${sizeConfig.fontSize} text-center`}
              >
                {label}
              </span>
            )}
            {lodInfo.level >= 4 && description && (
              <span className="text-xs opacity-80 text-center max-w-[120px] truncate">
                {description}
              </span>
            )}
          </div>
        ) : (
          // 일반 노드 레이아웃
          <div className="flex flex-col items-center justify-center relative">
            {/* 아이콘 */}
            {lodInfo.shouldShowIcon && (
              <Icon
                className={`${getIconSize()} ${isActive ? 'opacity-100' : 'opacity-70'}`}
              />
            )}

            {/* 활동 표시기 - LOD 3 이상에서만 */}
            {lodInfo.level >= 3 && (
              <div className="absolute -top-1 -right-1">
                {isActive ? (
                  <Activity className="w-3 h-3 text-green-400 animate-pulse" />
                ) : (
                  <Pause className="w-3 h-3 text-orange-400" />
                )}
              </div>
            )}

            {/* 가시성 표시기 - 미지정 노드용 */}
            {isUnassigned && lodInfo.level >= 2 && (
              <div className="absolute -bottom-1 -left-1">
                <EyeOff className="w-2 h-2 text-slate-400" />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Context Title - LOD 기반 표시 */}
      {!isCenter && shouldShowTitle && (
        <div
          className="absolute top-full mt-2 left-1/2 transform -translate-x-1/2 z-20"
          style={{
            opacity: lodInfo.labelOpacity,
            visibility: shouldShowTitle ? 'visible' : 'hidden',
            transform: `translateX(-50%) translateY(${isHovered ? '0px' : lodInfo.labelOpacity < 0.3 ? '-10px' : '0px'})`,
            transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          }}
          onMouseEnter={() => {
            if (hoverTimeoutRef.current) {
              clearTimeout(hoverTimeoutRef.current);
              hoverTimeoutRef.current = null;
            }
            setIsHovered(true);
          }}
          onMouseLeave={() => {
            hoverTimeoutRef.current = setTimeout(() => {
              setIsHovered(false);
            }, 150);
          }}
        >
          <div className="text-center">
            <div className="relative">
              <div
                className={`
                  font-semibold 
                  text-slate-800 
                  dark:text-slate-100 
                  whitespace-nowrap
                  backdrop-blur-md 
                  rounded-xl 
                  border 
                  shadow-lg
                  leading-tight
                  overflow-hidden
                  text-ellipsis
                  ${getResponsiveLabelStyle()}
                  ${isUnassigned ? 'bg-slate-100/80 border-slate-300 text-slate-600' : 'bg-white/90 border-slate-200 text-slate-800'}
                `}
                style={{
                  backgroundColor: isUnassigned
                    ? `rgba(248, 250, 252, ${0.8 + lodInfo.labelOpacity * 0.15})`
                    : isDimmed
                      ? `rgba(100, 116, 139, ${0.7 + lodInfo.labelOpacity * 0.2})`
                      : `rgba(255, 255, 255, ${0.9 + lodInfo.labelOpacity * 0.1})`,
                  borderColor: projectColor
                    ? `${projectColor}60`
                    : isUnassigned
                      ? `rgba(148, 163, 184, ${0.6 + lodInfo.labelOpacity * 0.3})`
                      : `rgba(99, 102, 241, ${0.4 + lodInfo.labelOpacity * 0.4})`,
                }}
              >
                {getTruncatedLabel()}
              </div>

              {/* 프로젝트 색상 오버레이 */}
              {projectColor && (
                <div
                  className="absolute inset-0 bg-gradient-to-br rounded-xl pointer-events-none"
                  style={{
                    background: `linear-gradient(135deg, ${projectColor}15 0%, transparent 100%)`,
                  }}
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Enhanced Tooltip - LOD 4에서만 */}
      {!isCenter &&
        isClicked &&
        lodInfo.level >= 4 &&
        createPortal(
          <div
            className="fixed inset-0 pointer-events-none"
            style={{ zIndex: 9999 }}
          >
            <div
              className={`${tooltipPosition.classes} pointer-events-auto`}
              style={{ zIndex: 9999 }}
            >
              <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-5 py-4 rounded-2xl shadow-2xl border border-slate-200/50 dark:border-slate-700/50 min-w-[300px] max-w-[380px] animate-in slide-in-from-left-2 duration-300">
                <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent rounded-2xl pointer-events-none"></div>

                <div className="relative z-10">
                  {/* Header */}
                  <div className="flex items-center gap-3 mb-3">
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: projectColor || theme.border }}
                    />
                    <div className="font-bold text-slate-900 dark:text-slate-100 text-lg truncate">
                      {label}
                    </div>
                  </div>

                  {/* Description */}
                  {description && (
                    <div className="text-slate-600 dark:text-slate-300 text-sm mb-4 leading-relaxed">
                      {description.length > 120
                        ? `${description.substring(0, 120)}...`
                        : description}
                    </div>
                  )}

                  {/* LOD Info */}
                  <div className="flex items-center justify-between mb-3">
                    <div className="text-xs text-slate-500">
                      LOD: {lodInfo.level} | Zoom: {zoomLevel.toFixed(2)}
                    </div>
                  </div>

                  {/* Status and Project Info */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div
                        className={`w-2 h-2 rounded-full ${isActive ? 'bg-green-500 animate-pulse' : 'bg-orange-400'}`}
                      />
                      <span className="text-sm text-slate-600 dark:text-slate-400">
                        {isActive ? 'Active' : 'Inactive'}
                      </span>
                    </div>

                    {projectName && (
                      <div
                        className="px-3 py-1 rounded-lg"
                        style={{
                          backgroundColor: projectColor
                            ? `${projectColor}20`
                            : '#3b82f620',
                          color: projectColor || '#3b82f6',
                        }}
                      >
                        <span className="text-xs font-medium">
                          {projectName}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Tooltip Arrow */}
                <div className={tooltipPosition.arrowClasses}>
                  <div className="w-4 h-4 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rotate-45 border border-slate-200/50 dark:border-slate-700/50" />
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Selection Ring - LOD별 다른 크기 */}
      {(selected || isSelected || isHighlighted) && lodInfo.level > 0 && (
        <div
          className={`absolute inset-0 ${isCenter ? 'rounded-xl' : 'rounded-full'} border-2 ${
            isSelected
              ? 'border-blue-500 animate-pulse shadow-lg shadow-blue-500/50'
              : isHighlighted
                ? 'border-green-400 animate-pulse shadow-md shadow-green-400/30'
                : 'border-blue-400 animate-pulse'
          }`}
          style={{
            width: lodInfo.nodeSize.width,
            height: lodInfo.nodeSize.height,
          }}
        />
      )}
    </div>
  );

  // 헬퍼 함수들
  function getResponsiveLabelStyle() {
    if (lodInfo.level <= 2) {
      return 'px-2 py-1 text-xs max-w-[100px]';
    } else if (lodInfo.level === 3) {
      return 'px-3 py-1.5 text-sm max-w-[150px]';
    } else {
      return 'px-4 py-2 text-sm max-w-[200px]';
    }
  }

  function getTruncatedLabel() {
    const maxLength = lodInfo.level <= 2 ? 12 : lodInfo.level === 3 ? 20 : 30;
    return label.length > maxLength
      ? `${label.substring(0, maxLength)}...`
      : label;
  }
}

// Different node variants for different use cases
export function SmallCustomNode(props: NodeProps<CustomNodeData>) {
  return (
    <CustomNode
      {...props}
      data={{ ...props.data, size: 'small', lodLevel: 1 }}
    />
  );
}

export function LargeCustomNode(props: NodeProps<CustomNodeData>) {
  return (
    <CustomNode
      {...props}
      data={{ ...props.data, size: 'large', lodLevel: 3 }}
    />
  );
}

export function CenterCustomNode(props: NodeProps<CustomNodeData>) {
  return (
    <CustomNode
      {...props}
      data={{ ...props.data, size: 'center', isCenter: true, lodLevel: 4 }}
    />
  );
}
