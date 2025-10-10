/**
 * 템플릿 추천 UI 컴포넌트
 */

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Progress } from '../ui/progress';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '../ui/collapsible';
import {
  Zap,
  FileText, // FileTemplate doesn't exist, use FileText instead
  Star,
  CheckCircle,
  Info,
  ArrowRight,
  ChevronDown,
  ChevronRight,
  Lightbulb,
  Target,
  List,
} from 'lucide-react';
import {
  TemplateRecommendationResponse,
} from '../../types/aiProcessing';
import { formatProcessingTime } from '../../utils/aiProcessing';
import toast from 'react-hot-toast';

interface TemplateRecommendationProps {
  recommendations?: TemplateRecommendationResponse;
  onApplyTemplate?: (templateId: string, mappingSuggestions?: Record<string, string>) => Promise<void>;
  isApplying?: boolean;
  className?: string;
}

export function TemplateRecommendation({
  recommendations,
  onApplyTemplate,
  isApplying = false,
  className = '',
}: TemplateRecommendationProps) {
  const [expandedTemplate, setExpandedTemplate] = useState<string | null>(null);
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null);
  const [expandedSections, setExpandedSections] = useState({
    characteristics: false,
    reasoning: true,
    mappings: false,
  });

  const toggleSection = (section: keyof typeof expandedSections) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  const toggleTemplateExpansion = (templateId: string) => {
    setExpandedTemplate(prev => prev === templateId ? null : templateId);
  };

  const handleTemplateSelect = (templateId: string) => {
    setSelectedTemplate(templateId);
  };

  const handleApplyTemplate = async (templateId: string) => {
    if (!onApplyTemplate) return;

    try {
      const mappingSuggestions = recommendations?.template_mapping_suggestions[templateId];
      await onApplyTemplate(templateId, mappingSuggestions);
      toast.success('템플릿이 성공적으로 적용되었습니다!');
    } catch (error) {
      toast.error('템플릿 적용 중 오류가 발생했습니다.');
    }
  };

  const getConfidenceColor = (score: number): string => {
    if (score >= 0.8) return 'text-green-600 bg-green-100';
    if (score >= 0.6) return 'text-yellow-600 bg-yellow-100';
    return 'text-orange-600 bg-orange-100';
  };

  const getConfidenceLabel = (score: number): string => {
    if (score >= 0.8) return '높음';
    if (score >= 0.6) return '보통';
    return '낮음';
  };

  if (!recommendations || recommendations.recommended_templates.length === 0) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Zap className="h-5 w-5 text-gray-400" />
            <span>템플릿 추천</span>
          </CardTitle>
          <CardDescription>
            문서 분석을 실행하면 적합한 템플릿을 추천해드립니다.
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
            <Zap className="h-5 w-5 text-purple-600" />
            <span>템플릿 추천</span>
            <Badge variant="secondary" className="bg-purple-100 text-purple-700">
              {recommendations.recommended_templates.length}개 추천
            </Badge>
          </div>
        </CardTitle>
        <CardDescription>
          문서 분석 결과를 바탕으로 적합한 템플릿을 추천합니다.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* 추천 템플릿 목록 */}
        <div className="space-y-3">
          {recommendations.recommended_templates.map((template, index) => (
            <Card key={template.template_id} className="relative">
              <CardContent className="pt-4">
                <div className="space-y-3">
                  {/* 템플릿 헤더 */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="flex items-center space-x-2">
                        <FileText className="h-4 w-4 text-purple-600" />
                        <h4 className="font-medium">{template.name}</h4>
                        {index === 0 && (
                          <Badge variant="default" className="bg-yellow-100 text-yellow-700">
                            <Star className="h-3 w-3 mr-1" />
                            추천
                          </Badge>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Badge 
                        variant="outline" 
                        className={getConfidenceColor(template.confidence_score)}
                      >
                        {getConfidenceLabel(template.confidence_score)} ({Math.round(template.confidence_score * 100)}%)
                      </Badge>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => toggleTemplateExpansion(template.template_id)}
                        className="h-6 w-6 p-0"
                      >
                        {expandedTemplate === template.template_id ? (
                          <ChevronDown className="h-4 w-4" />
                        ) : (
                          <ChevronRight className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </div>

                  {/* 신뢰도 바 */}
                  <div className="space-y-1">
                    <Progress value={template.confidence_score * 100} className="h-2" />
                  </div>

                  {/* 템플릿 설명 */}
                  <p className="text-sm text-gray-600">{template.description}</p>

                  {/* 추천 이유 */}
                  <div className="flex items-start space-x-2 bg-purple-50 p-3 rounded-lg">
                    <Info className="h-4 w-4 text-purple-600 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-xs font-medium text-purple-800 mb-1">추천 이유</p>
                      <p className="text-xs text-purple-700">{template.reason}</p>
                    </div>
                  </div>

                  {/* 확장 가능한 상세 정보 */}
                  <Collapsible
                    open={expandedTemplate === template.template_id}
                    onOpenChange={() => toggleTemplateExpansion(template.template_id)}
                  >
                    <CollapsibleContent className="pt-2 space-y-3">
                      {/* 템플릿 섹션 */}
                      {template.sections.length > 0 && (
                        <div>
                          <p className="text-sm font-medium mb-2 flex items-center space-x-2">
                            <List className="h-4 w-4" />
                            <span>포함된 섹션</span>
                          </p>
                          <div className="flex flex-wrap gap-1">
                            {template.sections.map((section, sectionIndex) => (
                              <Badge key={sectionIndex} variant="outline" className="text-xs">
                                {section}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* 섹션 매핑 제안 */}
                      {recommendations.template_mapping_suggestions[template.template_id] && (
                        <div>
                          <p className="text-sm font-medium mb-2 flex items-center space-x-2">
                            <Target className="h-4 w-4" />
                            <span>섹션 매핑</span>
                          </p>
                          <div className="bg-gray-50 p-3 rounded-lg space-y-1">
                            {Object.entries(recommendations.template_mapping_suggestions[template.template_id]).map(
                              ([templateSection, documentSection]) => (
                                <div key={templateSection} className="flex items-center space-x-2 text-xs">
                                  <span className="font-medium">{templateSection}</span>
                                  <ArrowRight className="h-3 w-3 text-gray-400" />
                                  <span className="text-gray-600">{documentSection}</span>
                                </div>
                              )
                            )}
                          </div>
                        </div>
                      )}
                    </CollapsibleContent>
                  </Collapsible>

                  {/* 액션 버튼 */}
                  <div className="flex space-x-2 pt-2">
                    <Button
                      size="sm"
                      onClick={() => handleApplyTemplate(template.template_id)}
                      disabled={isApplying}
                      className="flex-1"
                    >
                      {isApplying ? (
                        <>
                          <CheckCircle className="h-4 w-4 mr-2 animate-spin" />
                          적용 중...
                        </>
                      ) : (
                        <>
                          <CheckCircle className="h-4 w-4 mr-2" />
                          템플릿 적용
                        </>
                      )}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleTemplateSelect(template.template_id)}
                      className={selectedTemplate === template.template_id ? 'bg-purple-50' : ''}
                    >
                      {selectedTemplate === template.template_id ? '선택됨' : '선택'}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* 문서 특성 */}
        {recommendations.document_characteristics.length > 0 && (
          <Collapsible
            open={expandedSections.characteristics}
            onOpenChange={() => toggleSection('characteristics')}
          >
            <CollapsibleTrigger asChild>
              <Button variant="ghost" className="w-full justify-between p-0 h-auto">
                <div className="flex items-center space-x-2">
                  <Target className="h-4 w-4 text-blue-600" />
                  <span className="font-medium">문서 특성</span>
                  <Badge variant="outline">{recommendations.document_characteristics.length}개</Badge>
                </div>
                {expandedSections.characteristics ? (
                  <ChevronDown className="h-4 w-4" />
                ) : (
                  <ChevronRight className="h-4 w-4" />
                )}
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="pt-3">
              <div className="flex flex-wrap gap-1">
                {recommendations.document_characteristics.map((characteristic, index) => (
                  <Badge key={index} variant="outline" className="text-xs">
                    {characteristic}
                  </Badge>
                ))}
              </div>
            </CollapsibleContent>
          </Collapsible>
        )}

        {/* 추천 근거 */}
        <Collapsible
          open={expandedSections.reasoning}
          onOpenChange={() => toggleSection('reasoning')}
        >
          <CollapsibleTrigger asChild>
            <Button variant="ghost" className="w-full justify-between p-0 h-auto">
              <div className="flex items-center space-x-2">
                <Lightbulb className="h-4 w-4 text-yellow-600" />
                <span className="font-medium">추천 근거</span>
              </div>
              {expandedSections.reasoning ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronRight className="h-4 w-4" />
              )}
            </Button>
          </CollapsibleTrigger>
          <CollapsibleContent className="pt-3">
            <div className="space-y-3">
              {recommendations.confidence_summary && (
                <div className="bg-yellow-50 p-3 rounded-lg">
                  <p className="text-sm text-yellow-800">{recommendations.confidence_summary}</p>
                </div>
              )}
              {recommendations.recommendation_reasoning && (
                <div className="bg-blue-50 p-3 rounded-lg">
                  <p className="text-sm text-blue-800">{recommendations.recommendation_reasoning}</p>
                </div>
              )}
            </div>
          </CollapsibleContent>
        </Collapsible>

        {/* 처리 정보 */}
        <div className="text-xs text-gray-500 pt-2 border-t border-gray-100 flex justify-between">
          <span>처리 시간: {formatProcessingTime(recommendations.processing_time)}</span>
          <span>{new Date(recommendations.recommended_at).toLocaleString()}</span>
        </div>
      </CardContent>
    </Card>
  );
}

export default TemplateRecommendation;