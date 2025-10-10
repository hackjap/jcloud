import React, { useState, useCallback } from 'react';
import { MiniMap } from 'reactflow';
import {
  Minimize2,
  Maximize2,
  Eye,
  EyeOff,
  Settings,
  RotateCcw
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface EnhancedMiniMapProps {
  // 기본 설정
  nodeColor?: (node: any) => string;
  maskColor?: string;
  position?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
  
  // 커스터마이징
  showLabels?: boolean;
  showEdges?: boolean;
  interactive?: boolean;
  
  // 확장 기능
  onNodeClick?: (nodeId: string) => void;
  highlightedNodes?: string[];
  
  // 컨트롤 설정
  panOnDrag?: boolean;
  zoomOnScroll?: boolean;
  zoomOnDoubleClick?: boolean;
}

export const EnhancedMiniMap: React.FC<EnhancedMiniMapProps> = ({
  nodeColor,
  maskColor = 'rgba(0, 0, 0, 0.1)',
  position = 'bottom-right',
  showLabels = false,
  showEdges = true,
  interactive = true,
  onNodeClick,
  highlightedNodes = [],
  panOnDrag = true,
  zoomOnScroll = true,
  zoomOnDoubleClick = true
}) => {
  const [isVisible, setIsVisible] = useState(true);
  const [isExpanded, setIsExpanded] = useState(false);
  const [opacity, setOpacity] = useState(0.8);
  const [miniMapSize, setMiniMapSize] = useState({ width: 200, height: 150 });
  const [showSettings, setShowSettings] = useState(false);

  // 노드 색상 함수 (하이라이트 지원)
  const getNodeColor = useCallback((node: any) => {
    // 하이라이트된 노드
    if (highlightedNodes.includes(node.id)) {
      return '#f59e0b'; // amber-500
    }
    
    // 사용자 정의 색상 함수가 있으면 사용
    if (nodeColor) {
      return nodeColor(node);
    }
    
    // 노드 타입별 기본 색상
    if (node.type === 'project') {
      return '#10b981'; // emerald-500
    } else if (node.type === 'context') {
      return '#6366f1'; // indigo-500
    } else if (node.type === 'center') {
      return '#ef4444'; // red-500
    }
    
    return '#94a3b8'; // slate-400
  }, [nodeColor, highlightedNodes]);

  // 위치별 스타일
  const getPositionStyles = () => {
    const baseStyle = {
      position: 'absolute' as const,
      zIndex: 40,
      borderRadius: '8px',
      border: '1px solid rgba(0, 0, 0, 0.1)',
      backgroundColor: 'rgba(255, 255, 255, 0.95)',
      backdropFilter: 'blur(4px)',
      boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
      overflow: 'hidden'
    };

    switch (position) {
      case 'top-left':
        return { ...baseStyle, top: '16px', left: '16px' };
      case 'top-right':
        return { ...baseStyle, top: '16px', right: '16px' };
      case 'bottom-left':
        return { ...baseStyle, bottom: '16px', left: '16px' };
      case 'bottom-right':
      default:
        return { ...baseStyle, bottom: '16px', right: '16px' };
    }
  };

  // 크기 조정
  const handleSizeChange = useCallback((size: 'small' | 'medium' | 'large') => {
    switch (size) {
      case 'small':
        setMiniMapSize({ width: 150, height: 112 });
        break;
      case 'medium':
        setMiniMapSize({ width: 200, height: 150 });
        break;
      case 'large':
        setMiniMapSize({ width: 300, height: 225 });
        break;
    }
  }, []);

  if (!isVisible) {
    return (
      <div style={getPositionStyles()}>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setIsVisible(true)}
          className="h-8 w-8 p-0"
        >
          <Eye size={14} />
        </Button>
      </div>
    );
  }

  return (
    <div style={getPositionStyles()}>
      {/* 헤더 */}
      <div className="flex items-center justify-between p-2 bg-white/90 border-b border-gray-200">
        <div className="flex items-center gap-1">
          <span className="text-xs font-medium text-gray-700">미니맵</span>
          {highlightedNodes.length > 0 && (
            <div className="w-2 h-2 bg-amber-500 rounded-full animate-pulse" />
          )}
        </div>
        
        <div className="flex items-center gap-1">
          <Popover open={showSettings} onOpenChange={setShowSettings}>
            <PopoverTrigger asChild>
              <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                <Settings size={12} />
              </Button>
            </PopoverTrigger>
            <PopoverContent side="left" className="w-64 p-3">
              <div className="space-y-3">
                <div className="space-y-2">
                  <label className="text-xs font-medium">크기</label>
                  <Select
                    value={
                      miniMapSize.width === 150 ? 'small' :
                      miniMapSize.width === 200 ? 'medium' : 'large'
                    }
                    onValueChange={handleSizeChange}
                  >
                    <SelectTrigger className="h-8">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="small">작게</SelectItem>
                      <SelectItem value="medium">보통</SelectItem>
                      <SelectItem value="large">크게</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-medium">투명도</label>
                  <Slider
                    value={[opacity]}
                    onValueChange={([value]) => setOpacity(value)}
                    min={0.3}
                    max={1}
                    step={0.1}
                    className="w-full"
                  />
                  <div className="text-xs text-gray-500 text-center">
                    {Math.round(opacity * 100)}%
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium">라벨 표시</label>
                  <Switch
                    checked={showLabels}
                    onCheckedChange={() => {}}
                    disabled
                  />
                </div>

                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium">엣지 표시</label>
                  <Switch
                    checked={showEdges}
                    onCheckedChange={() => {}}
                    disabled
                  />
                </div>
              </div>
            </PopoverContent>
          </Popover>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsExpanded(!isExpanded)}
            className="h-6 w-6 p-0"
          >
            {isExpanded ? <Minimize2 size={12} /> : <Maximize2 size={12} />}
          </Button>
          
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsVisible(false)}
            className="h-6 w-6 p-0"
          >
            <EyeOff size={12} />
          </Button>
        </div>
      </div>

      {/* 미니맵 */}
      <div
        style={{
          width: isExpanded ? miniMapSize.width * 1.5 : miniMapSize.width,
          height: isExpanded ? miniMapSize.height * 1.5 : miniMapSize.height,
          opacity
        }}
      >
        <MiniMap
          nodeColor={getNodeColor}
          maskColor={maskColor}
          pannable={panOnDrag}
          zoomable={zoomOnScroll}
          onClick={onNodeClick}
          className="bg-transparent"
          style={{
            backgroundColor: 'transparent'
          }}
          nodeClassName={(node) => {
            let className = 'minimap-node';
            
            // 하이라이트된 노드
            if (highlightedNodes.includes(node.id)) {
              className += ' minimap-node-highlighted';
            }
            
            // 노드 타입별 클래스
            if (node.type === 'project') {
              className += ' minimap-node-project';
            } else if (node.type === 'context') {
              className += ' minimap-node-context';
            }
            
            return className;
          }}
        />
      </div>

      {/* 통계 정보 (확장된 경우) */}
      {isExpanded && (
        <div className="p-2 bg-white/90 border-t border-gray-200">
          <div className="text-xs space-y-1">
            <div className="flex justify-between">
              <span className="text-gray-600">하이라이트:</span>
              <span className="font-medium">{highlightedNodes.length}</span>
            </div>
          </div>
        </div>
      )}

      {/* CSS 스타일 */}
      <style jsx>{`
        .minimap-node {
          transition: all 0.2s ease;
        }
        
        .minimap-node-highlighted {
          filter: drop-shadow(0 0 4px #f59e0b);
          animation: pulse 2s infinite;
        }
        
        .minimap-node-project {
          border-radius: 4px;
        }
        
        .minimap-node-context {
          border-radius: 50%;
        }
        
        @keyframes pulse {
          0%, 100% {
            opacity: 1;
          }
          50% {
            opacity: 0.7;
          }
        }
      `}</style>
    </div>
  );
};