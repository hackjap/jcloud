/**
 * AI 처리 설정 패널 컴포넌트
 */

import { useState, useEffect } from 'react';
import { Button } from '../ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Switch } from '../ui/switch';
import { Badge } from '../ui/badge';
import { Label } from '../ui/label';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '../ui/collapsible';
import {
  Bot,
  Settings,
  Sparkles,
  FileText,
  Zap,
  ChevronDown,
  ChevronRight,
  AlertCircle,
  CheckCircle,
  Loader2,
} from 'lucide-react';
import {
  AIProcessingOptions,
  DEFAULT_AI_PROCESSING_OPTIONS,
  AIAnalysisOptions,
  AIEnhancementOptions,
  AIRecommendationOptions,
} from '../../types/aiProcessing';
import { checkAIAvailability } from '../../utils/aiProcessing';

interface AIProcessingPanelProps {
  onOptionsChange: (options: AIProcessingOptions) => void;
  disabled?: boolean;
  className?: string;
}

export function AIProcessingPanel({
  onOptionsChange,
  disabled = false,
  className = '',
}: AIProcessingPanelProps) {
  const [options, setOptions] = useState<AIProcessingOptions>(DEFAULT_AI_PROCESSING_OPTIONS);
  const [expandedSections, setExpandedSections] = useState({
    analysis: false,
    enhancement: false,
    recommendation: false,
  });
  const [aiAvailable, setAiAvailable] = useState<boolean | null>(null);
  const [isCheckingAI, setIsCheckingAI] = useState(true);

  // AI 사용 가능 여부 확인
  useEffect(() => {
    const checkAvailability = async () => {
      try {
        const available = await checkAIAvailability();
        setAiAvailable(available);
      } catch {
        setAiAvailable(false);
      } finally {
        setIsCheckingAI(false);
      }
    };

    checkAvailability();
  }, []);

  // 옵션 변경 시 부모에게 알림
  useEffect(() => {
    onOptionsChange(options);
  }, [options, onOptionsChange]);

  const toggleSection = (section: keyof typeof expandedSections) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  const updateMainOption = (key: keyof AIProcessingOptions, value: boolean | object) => {
    setOptions(prev => ({
      ...prev,
      [key]: value,
    }));
  };

  const updateAnalysisOption = (key: keyof AIAnalysisOptions, value: boolean) => {
    setOptions(prev => ({
      ...prev,
      analysis_options: {
        ...prev.analysis_options,
        [key]: value,
      },
    }));
  };

  const updateEnhancementOption = (key: keyof AIEnhancementOptions, value: boolean) => {
    setOptions(prev => ({
      ...prev,
      enhancement_options: {
        ...prev.enhancement_options,
        [key]: value,
      },
    }));
  };

  const updateRecommendationOption = (key: keyof AIRecommendationOptions, value: boolean | number) => {
    setOptions(prev => ({
      ...prev,
      recommendation_options: {
        ...prev.recommendation_options,
        [key]: value,
      },
    }));
  };

  const resetToDefaults = () => {
    setOptions(DEFAULT_AI_PROCESSING_OPTIONS);
  };

  const isProcessingEnabled = options.enable_analysis || options.enable_enhancement || options.enable_recommendation;

  // AI 사용 불가능한 경우 UI
  if (isCheckingAI) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Bot className="h-5 w-5" />
            <span>AI 처리 설정</span>
            <Loader2 className="h-4 w-4 animate-spin" />
          </CardTitle>
          <CardDescription>AI 기능 사용 가능 여부를 확인하고 있습니다...</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  if (aiAvailable === false) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Bot className="h-5 w-5 text-gray-400" />
            <span>AI 처리 설정</span>
            <AlertCircle className="h-4 w-4 text-red-500" />
          </CardTitle>
          <CardDescription className="text-red-600">
            현재 AI 기능을 사용할 수 없습니다. 관리자에게 문의하세요.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Bot className="h-5 w-5 text-emerald-600" />
            <span>AI 처리 설정</span>
            <CheckCircle className="h-4 w-4 text-green-500" />
          </div>
          <div className="flex items-center space-x-2">
            {isProcessingEnabled && (
              <Badge variant="secondary" className="bg-emerald-100 text-emerald-700">
                활성화됨
              </Badge>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={resetToDefaults}
              disabled={disabled}
            >
              기본값
            </Button>
          </div>
        </CardTitle>
        <CardDescription>
          AI를 활용해 문서 품질을 향상시키고 적합한 템플릿을 추천받을 수 있습니다.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* 1. 문서 분석 */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Switch
                id="enable-analysis"
                checked={options.enable_analysis}
                onCheckedChange={(checked) => updateMainOption('enable_analysis', checked)}
                disabled={disabled}
              />
              <Label
                htmlFor="enable-analysis"
                className="flex items-center space-x-2 cursor-pointer"
              >
                <FileText className="h-4 w-4 text-blue-600" />
                <span className="font-medium">문서 분석</span>
              </Label>
            </div>
            <Collapsible
              open={expandedSections.analysis}
              onOpenChange={() => toggleSection('analysis')}
            >
              <CollapsibleTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0"
                  disabled={!options.enable_analysis || disabled}
                >
                  {expandedSections.analysis ? (
                    <ChevronDown className="h-4 w-4" />
                  ) : (
                    <ChevronRight className="h-4 w-4" />
                  )}
                </Button>
              </CollapsibleTrigger>
            </Collapsible>
          </div>

          <p className="text-sm text-gray-600 ml-6">
            문서 구조, 타입, 품질을 자동으로 분석합니다.
          </p>

          <Collapsible
            open={expandedSections.analysis}
            onOpenChange={() => toggleSection('analysis')}
          >
            <CollapsibleContent className="ml-6 space-y-2 pt-2">
              <div className="grid grid-cols-2 gap-2">
                {Object.entries(options.analysis_options).map(([key, value]) => (
                  <div key={key} className="flex items-center space-x-2">
                    <Switch
                      id={`analysis-${key}`}
                      checked={value}
                      onCheckedChange={(checked) =>
                        updateAnalysisOption(key as keyof AIAnalysisOptions, checked)
                      }
                      disabled={!options.enable_analysis || disabled}
                      className="scale-75"
                    />
                    <Label
                      htmlFor={`analysis-${key}`}
                      className="text-xs cursor-pointer"
                    >
                      {getAnalysisOptionLabel(key)}
                    </Label>
                  </div>
                ))}
              </div>
            </CollapsibleContent>
          </Collapsible>
        </div>

        {/* 2. 품질 향상 */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Switch
                id="enable-enhancement"
                checked={options.enable_enhancement}
                onCheckedChange={(checked) => updateMainOption('enable_enhancement', checked)}
                disabled={disabled}
              />
              <Label
                htmlFor="enable-enhancement"
                className="flex items-center space-x-2 cursor-pointer"
              >
                <Sparkles className="h-4 w-4 text-yellow-600" />
                <span className="font-medium">품질 향상</span>
              </Label>
            </div>
            <Collapsible
              open={expandedSections.enhancement}
              onOpenChange={() => toggleSection('enhancement')}
            >
              <CollapsibleTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0"
                  disabled={!options.enable_enhancement || disabled}
                >
                  {expandedSections.enhancement ? (
                    <ChevronDown className="h-4 w-4" />
                  ) : (
                    <ChevronRight className="h-4 w-4" />
                  )}
                </Button>
              </CollapsibleTrigger>
            </Collapsible>
          </div>

          <p className="text-sm text-gray-600 ml-6">
            마크다운 구조를 정리하고 가독성을 개선합니다.
          </p>

          <Collapsible
            open={expandedSections.enhancement}
            onOpenChange={() => toggleSection('enhancement')}
          >
            <CollapsibleContent className="ml-6 space-y-2 pt-2">
              <div className="grid grid-cols-2 gap-2">
                {Object.entries(options.enhancement_options).map(([key, value]) => (
                  <div key={key} className="flex items-center space-x-2">
                    <Switch
                      id={`enhancement-${key}`}
                      checked={value}
                      onCheckedChange={(checked) =>
                        updateEnhancementOption(key as keyof AIEnhancementOptions, checked)
                      }
                      disabled={!options.enable_enhancement || disabled}
                      className="scale-75"
                    />
                    <Label
                      htmlFor={`enhancement-${key}`}
                      className="text-xs cursor-pointer"
                    >
                      {getEnhancementOptionLabel(key)}
                    </Label>
                  </div>
                ))}
              </div>
            </CollapsibleContent>
          </Collapsible>
        </div>

        {/* 3. 템플릿 추천 */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Switch
                id="enable-recommendation"
                checked={options.enable_recommendation}
                onCheckedChange={(checked) => updateMainOption('enable_recommendation', checked)}
                disabled={disabled}
              />
              <Label
                htmlFor="enable-recommendation"
                className="flex items-center space-x-2 cursor-pointer"
              >
                <Zap className="h-4 w-4 text-purple-600" />
                <span className="font-medium">템플릿 추천</span>
              </Label>
            </div>
            <Collapsible
              open={expandedSections.recommendation}
              onOpenChange={() => toggleSection('recommendation')}
            >
              <CollapsibleTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0"
                  disabled={!options.enable_recommendation || disabled}
                >
                  {expandedSections.recommendation ? (
                    <ChevronDown className="h-4 w-4" />
                  ) : (
                    <ChevronRight className="h-4 w-4" />
                  )}
                </Button>
              </CollapsibleTrigger>
            </Collapsible>
          </div>

          <p className="text-sm text-gray-600 ml-6">
            문서 내용에 적합한 템플릿을 자동으로 추천합니다.
          </p>

          <Collapsible
            open={expandedSections.recommendation}
            onOpenChange={() => toggleSection('recommendation')}
          >
            <CollapsibleContent className="ml-6 space-y-3 pt-2">
              <div className="space-y-2">
                <div className="flex items-center space-x-2">
                  <Label className="text-xs">최대 추천 개수:</Label>
                  <select
                    value={options.recommendation_options.max_recommendations}
                    onChange={(e) =>
                      updateRecommendationOption('max_recommendations', Number(e.target.value))
                    }
                    disabled={!options.enable_recommendation || disabled}
                    className="text-xs px-2 py-1 border rounded"
                  >
                    <option value={1}>1개</option>
                    <option value={2}>2개</option>
                    <option value={3}>3개</option>
                    <option value={5}>5개</option>
                  </select>
                </div>
                <div className="flex items-center space-x-2">
                  <Switch
                    id="include-mapping"
                    checked={options.recommendation_options.include_mapping}
                    onCheckedChange={(checked) =>
                      updateRecommendationOption('include_mapping', checked)
                    }
                    disabled={!options.enable_recommendation || disabled}
                    className="scale-75"
                  />
                  <Label htmlFor="include-mapping" className="text-xs cursor-pointer">
                    섹션 매핑 제안 포함
                  </Label>
                </div>
              </div>
            </CollapsibleContent>
          </Collapsible>
        </div>

        {!isProcessingEnabled && (
          <div className="text-center py-4 bg-gray-50 rounded-lg">
            <Settings className="h-8 w-8 text-gray-400 mx-auto mb-2" />
            <p className="text-sm text-gray-600">
              하나 이상의 AI 기능을 활성화해주세요.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// 분석 옵션 라벨 매핑
function getAnalysisOptionLabel(key: string): string {
  const labels: Record<string, string> = {
    analyze_structure: '구조 분석',
    detect_type: '타입 감지',
    assess_quality: '품질 평가',
    extract_entities: '핵심 정보 추출',
    check_completeness: '완성도 체크',
  };
  return labels[key] || key;
}

// 향상 옵션 라벨 매핑
function getEnhancementOptionLabel(key: string): string {
  const labels: Record<string, string> = {
    normalize_headers: '헤더 정규화',
    clean_tables: '표 정리',
    remove_noise: '노이즈 제거',
    improve_structure: '구조 개선',
    fix_formatting: '포맷팅 수정',
    enhance_readability: '가독성 향상',
  };
  return labels[key] || key;
}