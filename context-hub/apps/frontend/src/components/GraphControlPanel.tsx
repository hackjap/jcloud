import React, { useState, useCallback } from 'react';
import {
  Settings,
  Eye,
  Target,
  Grid,
  Layers,
  RotateCcw,
  Download,
  Upload,
  Play,
  Pause,
  ZoomIn,
  ZoomOut,
  Home,
  ChevronLeft,
  ChevronRight,
  BarChart3,
  Minimize2,
  Maximize2,
  RefreshCw,
  PanelRightOpen,
  PanelRightClose
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface PerformanceStats {
  cacheSize: number;
  hitCount: number;
  missCount: number;
  hitRate: string;
  dragState: {
    isDragging: boolean;
    draggedNodeId: string | null;
    totalDistance: number;
  };
  fisheyeStats: {
    isEnabled: boolean;
    mousePosition: { x: number; y: number } | null;
    effectRadius: number;
    maxScale: number;
  };
}

interface GraphControlPanelProps {
  // 레이아웃 컨트롤
  layoutMode: 'grid' | 'force' | 'circular';
  onLayoutModeChange: (mode: 'grid' | 'force' | 'circular') => void;
  
  // Fisheye 효과
  fisheyeEnabled: boolean;
  onToggleFisheye: () => void;
  fisheyeConfig: {
    maxScale: number;
    effectRadius: number;
    falloffRate: number;
  };
  onFisheyeConfigChange: (config: Partial<typeof fisheyeConfig>) => void;
  
  // 포커스 모드
  focusMode: {
    isActive: boolean;
    centerNodeId: string | null;
  };
  onDeactivateFocus: () => void;
  
  // 뷰포트 컨트롤
  onFitView: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetView: () => void;
  
  // 상태 관리
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onExportState: () => void;
  onImportState: (data: any) => void;
  
  // 성능 통계
  performanceStats: PerformanceStats;
  onClearCache: () => void;
  
  // 사이드 패널
  sidePanelOpen: boolean;
  onToggleSidePanel: () => void;
  
  // 애니메이션
  animationsEnabled: boolean;
  onToggleAnimations: () => void;
}

export const GraphControlPanel: React.FC<GraphControlPanelProps> = ({
  layoutMode,
  onLayoutModeChange,
  fisheyeEnabled,
  onToggleFisheye,
  fisheyeConfig,
  onFisheyeConfigChange,
  focusMode,
  onDeactivateFocus,
  onFitView,
  onZoomIn,
  onZoomOut,
  onResetView,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  onExportState,
  onImportState,
  performanceStats,
  onClearCache,
  sidePanelOpen,
  onToggleSidePanel,
  animationsEnabled,
  onToggleAnimations
}) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState('layout');

  // 파일 업로드 핸들러
  const handleFileUpload = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = JSON.parse(e.target?.result as string);
          onImportState(data);
        } catch (error) {
          console.error('Failed to import state:', error);
        }
      };
      reader.readAsText(file);
    }
  }, [onImportState]);

  return (
    <div className="absolute top-4 right-4 z-50">
      <Card className="bg-white/95 backdrop-blur-sm shadow-lg border border-gray-200">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-medium">그래프 컨트롤</CardTitle>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={onToggleSidePanel}
                className="h-6 w-6 p-0"
              >
                {sidePanelOpen ? <PanelRightClose size={14} /> : <PanelRightOpen size={14} />}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsCollapsed(!isCollapsed)}
                className="h-6 w-6 p-0"
              >
                {isCollapsed ? <ChevronLeft size={14} /> : <ChevronRight size={14} />}
              </Button>
            </div>
          </div>
        </CardHeader>
        
        {!isCollapsed && (
          <CardContent className="pt-0">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-64">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="layout" className="text-xs">레이아웃</TabsTrigger>
                <TabsTrigger value="effects" className="text-xs">효과</TabsTrigger>
                <TabsTrigger value="stats" className="text-xs">통계</TabsTrigger>
              </TabsList>

              {/* 레이아웃 탭 */}
              <TabsContent value="layout" className="space-y-3">
                {/* 뷰포트 컨트롤 */}
                <div className="space-y-2">
                  <h4 className="text-xs font-medium">뷰포트</h4>
                  <div className="flex gap-1">
                    <Button variant="outline" size="sm" onClick={onFitView}>
                      <Home size={14} />
                    </Button>
                    <Button variant="outline" size="sm" onClick={onZoomIn}>
                      <ZoomIn size={14} />
                    </Button>
                    <Button variant="outline" size="sm" onClick={onZoomOut}>
                      <ZoomOut size={14} />
                    </Button>
                    <Button variant="outline" size="sm" onClick={onResetView}>
                      <RotateCcw size={14} />
                    </Button>
                  </div>
                </div>

                <Separator />

                {/* 레이아웃 모드 */}
                <div className="space-y-2">
                  <h4 className="text-xs font-medium">레이아웃 모드</h4>
                  <Select value={layoutMode} onValueChange={onLayoutModeChange}>
                    <SelectTrigger className="h-8">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="grid">
                        <div className="flex items-center gap-2">
                          <Grid size={14} />
                          <span>그리드</span>
                        </div>
                      </SelectItem>
                      <SelectItem value="force">
                        <div className="flex items-center gap-2">
                          <Layers size={14} />
                          <span>포스</span>
                        </div>
                      </SelectItem>
                      <SelectItem value="circular">
                        <div className="flex items-center gap-2">
                          <Target size={14} />
                          <span>원형</span>
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <Separator />

                {/* 히스토리 컨트롤 */}
                <div className="space-y-2">
                  <h4 className="text-xs font-medium">히스토리</h4>
                  <div className="flex gap-1">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={onUndo}
                      disabled={!canUndo}
                    >
                      <RotateCcw size={14} />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={onRedo}
                      disabled={!canRedo}
                    >
                      <RefreshCw size={14} />
                    </Button>
                  </div>
                </div>
              </TabsContent>

              {/* 효과 탭 */}
              <TabsContent value="effects" className="space-y-3">
                {/* Fisheye 효과 */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-medium">Fisheye 효과</h4>
                    <Switch
                      checked={fisheyeEnabled}
                      onCheckedChange={onToggleFisheye}
                    />
                  </div>
                  
                  {fisheyeEnabled && (
                    <div className="space-y-2">
                      <div className="space-y-1">
                        <label className="text-xs text-gray-600">최대 확대율</label>
                        <Slider
                          value={[fisheyeConfig.maxScale]}
                          onValueChange={([value]) => 
                            onFisheyeConfigChange({ maxScale: value })
                          }
                          min={1.1}
                          max={3.0}
                          step={0.1}
                          className="w-full"
                        />
                        <div className="text-xs text-gray-500">
                          {fisheyeConfig.maxScale.toFixed(1)}x
                        </div>
                      </div>
                      
                      <div className="space-y-1">
                        <label className="text-xs text-gray-600">효과 반경</label>
                        <Slider
                          value={[fisheyeConfig.effectRadius]}
                          onValueChange={([value]) => 
                            onFisheyeConfigChange({ effectRadius: value })
                          }
                          min={50}
                          max={300}
                          step={10}
                          className="w-full"
                        />
                        <div className="text-xs text-gray-500">
                          {fisheyeConfig.effectRadius}px
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <Separator />

                {/* 포커스 모드 */}
                <div className="space-y-2">
                  <h4 className="text-xs font-medium">포커스 모드</h4>
                  {focusMode.isActive ? (
                    <div className="space-y-2">
                      <Badge variant="secondary" className="w-full justify-center">
                        활성화됨
                      </Badge>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={onDeactivateFocus}
                        className="w-full"
                      >
                        비활성화
                      </Button>
                    </div>
                  ) : (
                    <Badge variant="outline" className="w-full justify-center">
                      비활성화됨
                    </Badge>
                  )}
                </div>

                <Separator />

                {/* 애니메이션 */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-medium">애니메이션</h4>
                    <Switch
                      checked={animationsEnabled}
                      onCheckedChange={onToggleAnimations}
                    />
                  </div>
                </div>
              </TabsContent>

              {/* 통계 탭 */}
              <TabsContent value="stats" className="space-y-3">
                {/* 캐시 통계 */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-medium">캐시</h4>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={onClearCache}
                    >
                      정리
                    </Button>
                  </div>
                  <div className="text-xs space-y-1">
                    <div className="flex justify-between">
                      <span>크기:</span>
                      <span>{performanceStats.cacheSize}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>적중률:</span>
                      <span>{performanceStats.hitRate}</span>
                    </div>
                  </div>
                </div>

                <Separator />

                {/* 드래그 상태 */}
                <div className="space-y-2">
                  <h4 className="text-xs font-medium">드래그</h4>
                  <div className="text-xs space-y-1">
                    <div className="flex justify-between">
                      <span>상태:</span>
                      <Badge variant={performanceStats.dragState.isDragging ? "default" : "outline"}>
                        {performanceStats.dragState.isDragging ? "드래그 중" : "대기"}
                      </Badge>
                    </div>
                    {performanceStats.dragState.totalDistance > 0 && (
                      <div className="flex justify-between">
                        <span>거리:</span>
                        <span>{Math.round(performanceStats.dragState.totalDistance)}px</span>
                      </div>
                    )}
                  </div>
                </div>

                <Separator />

                {/* 상태 저장/로드 */}
                <div className="space-y-2">
                  <h4 className="text-xs font-medium">상태 관리</h4>
                  <div className="flex gap-1">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={onExportState}
                      className="flex-1"
                    >
                      <Download size={14} />
                    </Button>
                    <label htmlFor="import-file">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        asChild
                      >
                        <span>
                          <Upload size={14} />
                        </span>
                      </Button>
                    </label>
                    <input
                      id="import-file"
                      type="file"
                      accept=".json"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        )}
      </Card>
    </div>
  );
};