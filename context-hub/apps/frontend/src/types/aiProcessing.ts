/**
 * AI 처리 관련 타입 정의
 */

// 문서 분석 관련 타입
export interface DocumentAnalysisRequest {
  markdown_content: string;
  original_filename?: string;
  analysis_options?: Record<string, boolean>;
}

export interface BasicInfo {
  title: string;
  filename: string;
  word_count: number;
  character_count: number;
  line_count: number;
  non_empty_line_count: number;
  header_count: number;
  table_count: number;
  code_block_count: number;
  list_item_count: number;
  estimated_reading_time_minutes: number;
}

export interface StructureAnalysis {
  has_headers: boolean;
  header_levels: number[];
  has_tables: boolean;
  has_code_blocks: boolean;
  has_lists: boolean;
  main_sections: string[];
  estimated_reading_time: string;
}

export interface QualityAssessment {
  structure_quality: number;
  content_quality: number;
  readability_score: number;
  overall_quality: number;
}

export interface CompletenessCheck {
  document_type: string;
  required_sections: string[];
  found_sections: string[];
  missing_sections: string[];
  completeness_ratio: number;
  is_complete: boolean;
}

export interface DocumentAnalysisResponse {
  document_type: string;
  confidence_score: number;
  basic_info: BasicInfo;
  structure_analysis: StructureAnalysis;
  quality_assessment: QualityAssessment;
  key_entities: string[];
  completeness_check: CompletenessCheck;
  quality_issues: string[];
  recommended_improvements: string[];
  processing_time: number;
  analyzed_at: string;
  analysis_options: Record<string, boolean>;
  error?: string;
}

// 마크다운 향상 관련 타입
export interface MarkdownEnhancementRequest {
  markdown_content: string;
  enhancement_options?: Record<string, boolean>;
}

export interface MarkdownEnhancementResponse {
  enhanced_markdown: string;
  original_length: number;
  enhanced_length: number;
  applied_enhancements: string[];
  quality_score: number;
  ai_quality_score: number;
  improvement_summary: string;
  enhancement_options: Record<string, boolean>;
  processing_time: number;
  enhanced_at: string;
  error?: string;
}

// 템플릿 추천 관련 타입
export interface TemplateRecommendation {
  template_id: string;
  name: string;
  description: string;
  confidence_score: number;
  reason: string;
  sections: string[];
}

export interface TemplateRecommendationRequest {
  markdown_content: string;
  document_analysis?: DocumentAnalysisResponse;
  max_recommendations?: number;
}

export interface TemplateRecommendationResponse {
  recommended_templates: TemplateRecommendation[];
  template_mapping_suggestions: Record<string, Record<string, string>>;
  document_characteristics: string[];
  confidence_summary: string;
  recommendation_reasoning: string;
  processing_time: number;
  recommended_at: string;
  error?: string;
}

// 템플릿 적용 관련 타입
export interface TemplateApplicationRequest {
  markdown_content: string;
  template_id: string;
  mapping_suggestions?: Record<string, string>;
  custom_options?: Record<string, any>;
}

export interface TemplateApplicationResponse {
  applied_markdown: string;
  template_id: string;
  template_name: string;
  applied_sections: string[];
  missing_sections: string[];
  section_mapping: Record<string, string>;
  application_issues: string[];
  quality_improvement: number;
  processing_time: number;
  applied_at: string;
  error?: string;
}

// AI 처리 헬스체크 타입
export interface AIProcessingHealthCheck {
  status: string;
  ai_client_status: Record<string, any>;
  document_analyzer_status: Record<string, any>;
  markdown_enhancer_status: Record<string, any>;
  template_recommender_status: Record<string, any>;
  last_check_time: string;
  error_count: number;
  warnings: string[];
}

// AI 처리 상태 타입
export type AIProcessingStage = 
  | 'idle'
  | 'analyzing'
  | 'enhancing'
  | 'recommending'
  | 'applying'
  | 'completed'
  | 'error';

export interface AIProcessingState {
  stage: AIProcessingStage;
  progress: number;
  message: string;
  analysis?: DocumentAnalysisResponse;
  enhancement?: MarkdownEnhancementResponse;
  recommendations?: TemplateRecommendationResponse;
  application?: TemplateApplicationResponse;
  error?: string;
}

// AI 처리 옵션 타입
export interface AIAnalysisOptions extends Record<string, boolean> {
  analyze_structure: boolean;
  detect_type: boolean;
  assess_quality: boolean;
  extract_entities: boolean;
  check_completeness: boolean;
}

export interface AIEnhancementOptions extends Record<string, boolean> {
  normalize_headers: boolean;
  clean_tables: boolean;
  remove_noise: boolean;
  improve_structure: boolean;
  fix_formatting: boolean;
  enhance_readability: boolean;
}

export interface AIRecommendationOptions {
  max_recommendations: number;
  include_mapping: boolean;
}

export interface AIProcessingOptions {
  enable_analysis: boolean;
  enable_enhancement: boolean;
  enable_recommendation: boolean;
  analysis_options: AIAnalysisOptions;
  enhancement_options: AIEnhancementOptions;
  recommendation_options: AIRecommendationOptions;
}

// 기존 ConversionResult 타입 확장
export interface EnhancedConversionResult {
  markdown: string;
  title: string;
  metadata?: Record<string, any>;
  original_filename: string;
  file_size: number;
  processing_time: number;
  
  // AI 처리 결과 추가
  ai_analysis?: DocumentAnalysisResponse;
  enhanced_markdown?: string;
  enhancement_result?: MarkdownEnhancementResponse;
  template_recommendations?: TemplateRecommendationResponse;
  ai_processing_time?: number;
  ai_processing_summary?: string;
}

// 문서 타입 열거형
export enum DocumentType {
  PRD = 'PRD',
  TRD = 'TRD',
  ADR = 'ADR',
  SOP = 'SOP',
  API_DOC = 'API_DOC',
  USER_GUIDE = 'USER_GUIDE',
  TEST_REPORT = 'TEST_REPORT',
  MEETING_NOTES = 'MEETING_NOTES',
  DESIGN_DOC = 'DESIGN_DOC',
  RELEASE_NOTES = 'RELEASE_NOTES',
  OTHER = 'OTHER'
}

// 품질 점수 색상 및 라벨
export const getQualityScoreColor = (score: number): string => {
  if (score >= 0.8) return 'text-green-600';
  if (score >= 0.6) return 'text-yellow-600';
  if (score >= 0.4) return 'text-orange-600';
  return 'text-red-600';
};

export const getQualityScoreLabel = (score: number): string => {
  if (score >= 0.8) return '우수';
  if (score >= 0.6) return '양호';
  if (score >= 0.4) return '보통';
  return '개선 필요';
};

// 문서 타입 한글 라벨
export const getDocumentTypeLabel = (type: string): string => {
  const labels: Record<string, string> = {
    PRD: '제품 요구사항 문서',
    TRD: '기술 요구사항 문서',
    ADR: '아키텍처 결정 기록',
    SOP: '표준 운영 절차',
    API_DOC: 'API 문서',
    USER_GUIDE: '사용자 가이드',
    TEST_REPORT: '테스트 보고서',
    MEETING_NOTES: '회의록',
    DESIGN_DOC: '설계 문서',
    RELEASE_NOTES: '릴리스 노트',
    OTHER: '기타'
  };
  return labels[type] || '알 수 없음';
};

// 디폴트 AI 처리 옵션
export const DEFAULT_AI_ANALYSIS_OPTIONS: AIAnalysisOptions = {
  analyze_structure: true,
  detect_type: true,
  assess_quality: true,
  extract_entities: true,
  check_completeness: true,
};

export const DEFAULT_AI_ENHANCEMENT_OPTIONS: AIEnhancementOptions = {
  normalize_headers: true,
  clean_tables: true,
  remove_noise: true,
  improve_structure: true,
  fix_formatting: true,
  enhance_readability: true,
};

export const DEFAULT_AI_RECOMMENDATION_OPTIONS: AIRecommendationOptions = {
  max_recommendations: 3,
  include_mapping: true,
};

export const DEFAULT_AI_PROCESSING_OPTIONS: AIProcessingOptions = {
  enable_analysis: true,
  enable_enhancement: false,
  enable_recommendation: true,
  analysis_options: DEFAULT_AI_ANALYSIS_OPTIONS,
  enhancement_options: DEFAULT_AI_ENHANCEMENT_OPTIONS,
  recommendation_options: DEFAULT_AI_RECOMMENDATION_OPTIONS,
};