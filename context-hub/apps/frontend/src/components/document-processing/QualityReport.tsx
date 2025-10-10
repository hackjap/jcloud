/**
 * AI 품질 분석 결과 표시 컴포넌트
 */

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Progress } from '../ui/progress';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '../ui/collapsible';
import {
  BarChart3,
  FileText,
  CheckCircle,
  AlertTriangle,
  Info,
  TrendingUp,
  Eye,
  ChevronDown,
  ChevronRight,
  Clock,
  Hash,
  Type,
  List,
  Users,
} from 'lucide-react';
import {
  DocumentAnalysisResponse,
  MarkdownEnhancementResponse,
  getQualityScoreColor,
  getQualityScoreLabel,
  getDocumentTypeLabel,
} from '../../types/aiProcessing';
import { formatProcessingTime } from '../../utils/aiProcessing';

interface QualityReportProps {
  analysis?: DocumentAnalysisResponse;
  enhancement?: MarkdownEnhancementResponse;
  className?: string;
}

export function QualityReport({
  analysis,
  enhancement,
  className = '',
}: QualityReportProps) {
  const [expandedSections, setExpandedSections] = useState({
    overview: true,
    structure: false,
    quality: true,
    completeness: false,
    entities: false,
    improvements: true,
    enhancement: !!enhancement,
  });

  const toggleSection = (section: keyof typeof expandedSections) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  if (!analysis && !enhancement) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <BarChart3 className="h-5 w-5 text-gray-400" />
            <span>품질 분석 결과</span>
          </CardTitle>
          <CardDescription>
            문서 분석을 실행하면 결과가 여기에 표시됩니다.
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
            <BarChart3 className="h-5 w-5 text-emerald-600" />
            <span>품질 분석 결과</span>
          </div>
          {analysis && (
            <Badge
              variant="secondary"
              className={`${getQualityScoreColor(analysis.quality_assessment.overall_quality)} bg-opacity-10`}
            >
              {getQualityScoreLabel(analysis.quality_assessment.overall_quality)}
            </Badge>
          )}
        </CardTitle>
        <CardDescription>
          AI가 분석한 문서의 품질 및 구조 정보입니다.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {analysis && (
          <>
            {/* 기본 개요 */}
            <Collapsible
              open={expandedSections.overview}
              onOpenChange={() => toggleSection('overview')}
            >
              <CollapsibleTrigger asChild>
                <Button variant="ghost" className="w-full justify-between p-0 h-auto">
                  <div className="flex items-center space-x-2">
                    <Info className="h-4 w-4 text-blue-600" />
                    <span className="font-medium">문서 개요</span>
                  </div>
                  {expandedSections.overview ? (
                    <ChevronDown className="h-4 w-4" />
                  ) : (
                    <ChevronRight className="h-4 w-4" />
                  )}
                </Button>
              </CollapsibleTrigger>
              <CollapsibleContent className="pt-3">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-3">
                    <div className="flex items-center space-x-2">
                      <FileText className="h-4 w-4 text-gray-500" />
                      <div>
                        <p className="text-sm font-medium">문서 타입</p>
                        <p className="text-xs text-gray-600">
                          {getDocumentTypeLabel(analysis.document_type)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <TrendingUp className="h-4 w-4 text-gray-500" />
                      <div>
                        <p className="text-sm font-medium">신뢰도</p>
                        <p className="text-xs text-gray-600">
                          {Math.round(analysis.confidence_score * 100)}%
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Clock className="h-4 w-4 text-gray-500" />
                      <div>
                        <p className="text-sm font-medium">처리 시간</p>
                        <p className="text-xs text-gray-600">
                          {formatProcessingTime(analysis.processing_time)}
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <div className="flex items-center space-x-2">
                      <Type className="h-4 w-4 text-gray-500" />
                      <div>
                        <p className="text-sm font-medium">단어 수</p>
                        <p className="text-xs text-gray-600">
                          {analysis.basic_info.word_count.toLocaleString()}개
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Hash className="h-4 w-4 text-gray-500" />
                      <div>
                        <p className="text-sm font-medium">라인 수</p>
                        <p className="text-xs text-gray-600">
                          {analysis.basic_info.line_count.toLocaleString()}줄
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Eye className="h-4 w-4 text-gray-500" />
                      <div>
                        <p className="text-sm font-medium">예상 읽기 시간</p>
                        <p className="text-xs text-gray-600">
                          {analysis.basic_info.estimated_reading_time_minutes}분
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </CollapsibleContent>
            </Collapsible>

            {/* 문서 구조 */}
            <Collapsible
              open={expandedSections.structure}
              onOpenChange={() => toggleSection('structure')}
            >
              <CollapsibleTrigger asChild>
                <Button variant="ghost" className="w-full justify-between p-0 h-auto">
                  <div className="flex items-center space-x-2">
                    <List className="h-4 w-4 text-purple-600" />
                    <span className="font-medium">문서 구조</span>
                  </div>
                  {expandedSections.structure ? (
                    <ChevronDown className="h-4 w-4" />
                  ) : (
                    <ChevronRight className="h-4 w-4" />
                  )}
                </Button>
              </CollapsibleTrigger>
              <CollapsibleContent className="pt-3">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">헤더</span>
                      <Badge variant={analysis.structure_analysis.has_headers ? 'default' : 'secondary'}>
                        {analysis.basic_info.header_count}개
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm">표</span>
                      <Badge variant={analysis.structure_analysis.has_tables ? 'default' : 'secondary'}>
                        {analysis.basic_info.table_count}개
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm">코드 블록</span>
                      <Badge variant={analysis.structure_analysis.has_code_blocks ? 'default' : 'secondary'}>
                        {analysis.basic_info.code_block_count}개
                      </Badge>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">목록</span>
                      <Badge variant={analysis.structure_analysis.has_lists ? 'default' : 'secondary'}>
                        {analysis.basic_info.list_item_count}개
                      </Badge>
                    </div>
                    {analysis.structure_analysis.main_sections.length > 0 && (
                      <div className="col-span-2">
                        <p className="text-sm font-medium mb-2">주요 섹션</p>
                        <div className="flex flex-wrap gap-1">
                          {analysis.structure_analysis.main_sections.slice(0, 5).map((section, index) => (
                            <Badge key={index} variant="outline" className="text-xs">
                              {section}
                            </Badge>
                          ))}
                          {analysis.structure_analysis.main_sections.length > 5 && (
                            <Badge variant="outline" className="text-xs">
                              +{analysis.structure_analysis.main_sections.length - 5}개
                            </Badge>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </CollapsibleContent>
            </Collapsible>

            {/* 품질 평가 */}
            <Collapsible
              open={expandedSections.quality}
              onOpenChange={() => toggleSection('quality')}
            >
              <CollapsibleTrigger asChild>
                <Button variant="ghost" className="w-full justify-between p-0 h-auto">
                  <div className="flex items-center space-x-2">
                    <BarChart3 className="h-4 w-4 text-green-600" />
                    <span className="font-medium">품질 평가</span>
                  </div>
                  {expandedSections.quality ? (
                    <ChevronDown className="h-4 w-4" />
                  ) : (
                    <ChevronRight className="h-4 w-4" />
                  )}
                </Button>
              </CollapsibleTrigger>
              <CollapsibleContent className="pt-3">
                <div className="space-y-3">
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm">구조 품질</span>
                      <span className={`text-sm font-medium ${getQualityScoreColor(analysis.quality_assessment.structure_quality)}`}>
                        {Math.round(analysis.quality_assessment.structure_quality * 100)}%
                      </span>
                    </div>
                    <Progress 
                      value={analysis.quality_assessment.structure_quality * 100} 
                      className="h-2"
                    />
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm">내용 품질</span>
                      <span className={`text-sm font-medium ${getQualityScoreColor(analysis.quality_assessment.content_quality)}`}>
                        {Math.round(analysis.quality_assessment.content_quality * 100)}%
                      </span>
                    </div>
                    <Progress 
                      value={analysis.quality_assessment.content_quality * 100} 
                      className="h-2"
                    />
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm">가독성</span>
                      <span className={`text-sm font-medium ${getQualityScoreColor(analysis.quality_assessment.readability_score)}`}>
                        {Math.round(analysis.quality_assessment.readability_score * 100)}%
                      </span>
                    </div>
                    <Progress 
                      value={analysis.quality_assessment.readability_score * 100} 
                      className="h-2"
                    />
                  </div>
                  <div className="pt-2 border-t border-gray-100">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium">전체 품질</span>
                      <span className={`text-lg font-bold ${getQualityScoreColor(analysis.quality_assessment.overall_quality)}`}>
                        {Math.round(analysis.quality_assessment.overall_quality * 100)}%
                      </span>
                    </div>
                  </div>
                </div>
              </CollapsibleContent>
            </Collapsible>

            {/* 완성도 체크 */}
            {analysis.completeness_check && (
              <Collapsible
                open={expandedSections.completeness}
                onOpenChange={() => toggleSection('completeness')}
              >
                <CollapsibleTrigger asChild>
                  <Button variant="ghost" className="w-full justify-between p-0 h-auto">
                    <div className="flex items-center space-x-2">
                      <CheckCircle className="h-4 w-4 text-blue-600" />
                      <span className="font-medium">완성도 체크</span>
                      <Badge variant={analysis.completeness_check.is_complete ? 'default' : 'secondary'}>
                        {Math.round(analysis.completeness_check.completeness_ratio * 100)}%
                      </Badge>
                    </div>
                    {expandedSections.completeness ? (
                      <ChevronDown className="h-4 w-4" />
                    ) : (
                      <ChevronRight className="h-4 w-4" />
                    )}
                  </Button>
                </CollapsibleTrigger>
                <CollapsibleContent className="pt-3">
                  <div className="space-y-3">
                    <Progress 
                      value={analysis.completeness_check.completeness_ratio * 100} 
                      className="h-3"
                    />
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="font-medium text-green-600 mb-1">포함된 섹션</p>
                        <div className="space-y-1">
                          {analysis.completeness_check.found_sections.map((section, index) => (
                            <div key={index} className="flex items-center space-x-1">
                              <CheckCircle className="h-3 w-3 text-green-500" />
                              <span className="text-xs">{section}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                      <div>
                        <p className="font-medium text-orange-600 mb-1">누락된 섹션</p>
                        <div className="space-y-1">
                          {analysis.completeness_check.missing_sections.map((section, index) => (
                            <div key={index} className="flex items-center space-x-1">
                              <AlertTriangle className="h-3 w-3 text-orange-500" />
                              <span className="text-xs">{section}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </CollapsibleContent>
              </Collapsible>
            )}

            {/* 핵심 엔티티 */}
            {analysis.key_entities.length > 0 && (
              <Collapsible
                open={expandedSections.entities}
                onOpenChange={() => toggleSection('entities')}
              >
                <CollapsibleTrigger asChild>
                  <Button variant="ghost" className="w-full justify-between p-0 h-auto">
                    <div className="flex items-center space-x-2">
                      <Users className="h-4 w-4 text-indigo-600" />
                      <span className="font-medium">핵심 정보</span>
                      <Badge variant="outline">{analysis.key_entities.length}개</Badge>
                    </div>
                    {expandedSections.entities ? (
                      <ChevronDown className="h-4 w-4" />
                    ) : (
                      <ChevronRight className="h-4 w-4" />
                    )}
                  </Button>
                </CollapsibleTrigger>
                <CollapsibleContent className="pt-3">
                  <div className="flex flex-wrap gap-1">
                    {analysis.key_entities.map((entity, index) => (
                      <Badge key={index} variant="outline" className="text-xs">
                        {entity}
                      </Badge>
                    ))}
                  </div>
                </CollapsibleContent>
              </Collapsible>
            )}

            {/* 개선 사항 */}
            {(analysis.quality_issues.length > 0 || analysis.recommended_improvements.length > 0) && (
              <Collapsible
                open={expandedSections.improvements}
                onOpenChange={() => toggleSection('improvements')}
              >
                <CollapsibleTrigger asChild>
                  <Button variant="ghost" className="w-full justify-between p-0 h-auto">
                    <div className="flex items-center space-x-2">
                      <AlertTriangle className="h-4 w-4 text-yellow-600" />
                      <span className="font-medium">개선 사항</span>
                      <Badge variant="outline">
                        {analysis.quality_issues.length + analysis.recommended_improvements.length}개
                      </Badge>
                    </div>
                    {expandedSections.improvements ? (
                      <ChevronDown className="h-4 w-4" />
                    ) : (
                      <ChevronRight className="h-4 w-4" />
                    )}
                  </Button>
                </CollapsibleTrigger>
                <CollapsibleContent className="pt-3">
                  <div className="space-y-3">
                    {analysis.quality_issues.length > 0 && (
                      <div>
                        <p className="text-sm font-medium text-red-600 mb-2">품질 이슈</p>
                        <div className="space-y-1">
                          {analysis.quality_issues.map((issue, index) => (
                            <div key={index} className="flex items-start space-x-2">
                              <AlertTriangle className="h-3 w-3 text-red-500 mt-0.5 flex-shrink-0" />
                              <span className="text-xs text-gray-700">{issue}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    {analysis.recommended_improvements.length > 0 && (
                      <div>
                        <p className="text-sm font-medium text-blue-600 mb-2">추천 개선사항</p>
                        <div className="space-y-1">
                          {analysis.recommended_improvements.map((improvement, index) => (
                            <div key={index} className="flex items-start space-x-2">
                              <TrendingUp className="h-3 w-3 text-blue-500 mt-0.5 flex-shrink-0" />
                              <span className="text-xs text-gray-700">{improvement}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </CollapsibleContent>
              </Collapsible>
            )}
          </>
        )}

        {/* 품질 향상 결과 */}
        {enhancement && (
          <Collapsible
            open={expandedSections.enhancement}
            onOpenChange={() => toggleSection('enhancement')}
          >
            <CollapsibleTrigger asChild>
              <Button variant="ghost" className="w-full justify-between p-0 h-auto">
                <div className="flex items-center space-x-2">
                  <TrendingUp className="h-4 w-4 text-emerald-600" />
                  <span className="font-medium">품질 향상 결과</span>
                  <Badge variant="default" className="bg-emerald-100 text-emerald-700">
                    {getQualityScoreLabel(enhancement.ai_quality_score)}
                  </Badge>
                </div>
                {expandedSections.enhancement ? (
                  <ChevronDown className="h-4 w-4" />
                ) : (
                  <ChevronRight className="h-4 w-4" />
                )}
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="pt-3">
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-4 text-center">
                  <div>
                    <p className="text-xs text-gray-500">원본 길이</p>
                    <p className="text-sm font-medium">{enhancement.original_length.toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">향상 후 길이</p>
                    <p className="text-sm font-medium">{enhancement.enhanced_length.toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">품질 점수</p>
                    <p className={`text-sm font-medium ${getQualityScoreColor(enhancement.ai_quality_score)}`}>
                      {Math.round(enhancement.ai_quality_score * 100)}%
                    </p>
                  </div>
                </div>
                
                {enhancement.applied_enhancements.length > 0 && (
                  <div>
                    <p className="text-sm font-medium mb-2">적용된 개선사항</p>
                    <div className="flex flex-wrap gap-1">
                      {enhancement.applied_enhancements.map((enhancement_item, index) => (
                        <Badge key={index} variant="outline" className="text-xs">
                          {enhancement_item}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {enhancement.improvement_summary && (
                  <div className="bg-emerald-50 p-3 rounded-lg">
                    <p className="text-xs text-emerald-700">{enhancement.improvement_summary}</p>
                  </div>
                )}
              </div>
            </CollapsibleContent>
          </Collapsible>
        )}
      </CardContent>
    </Card>
  );
}

export default QualityReport;