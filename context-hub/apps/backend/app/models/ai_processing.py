"""
AI 처리 관련 모델
"""

from typing import Any

from pydantic import BaseModel, Field


class DocumentAnalysisRequest(BaseModel):
    """문서 분석 요청 모델"""

    markdown_content: str = Field(..., description="분석할 마크다운 내용")
    original_filename: str = Field(default="", description="원본 파일명")
    analysis_options: dict[str, bool] = Field(
        default={
            "analyze_structure": True,
            "detect_type": True,
            "assess_quality": True,
            "extract_entities": True,
            "check_completeness": True,
        },
        description="분석 옵션",
    )


class StructureAnalysis(BaseModel):
    """문서 구조 분석 결과"""

    has_headers: bool = Field(default=False, description="헤더 포함 여부")
    header_levels: list[int] = Field(default=[], description="헤더 레벨 목록")
    has_tables: bool = Field(default=False, description="표 포함 여부")
    has_code_blocks: bool = Field(default=False, description="코드 블록 포함 여부")
    has_lists: bool = Field(default=False, description="목록 포함 여부")
    main_sections: list[str] = Field(default=[], description="주요 섹션 목록")
    estimated_reading_time: str = Field(default="", description="예상 읽기 시간")


class BasicInfo(BaseModel):
    """기본 문서 정보"""

    title: str = Field(default="", description="문서 제목")
    filename: str = Field(default="", description="파일명")
    word_count: int = Field(default=0, description="단어 수")
    character_count: int = Field(default=0, description="문자 수")
    line_count: int = Field(default=0, description="라인 수")
    non_empty_line_count: int = Field(default=0, description="비어있지 않은 라인 수")
    header_count: int = Field(default=0, description="헤더 수")
    table_count: int = Field(default=0, description="표 수")
    code_block_count: int = Field(default=0, description="코드 블록 수")
    list_item_count: int = Field(default=0, description="목록 항목 수")
    estimated_reading_time_minutes: int = Field(
        default=0, description="예상 읽기 시간(분)"
    )


class QualityAssessment(BaseModel):
    """품질 평가 결과"""

    structure_quality: float = Field(
        default=0.0, description="구조 품질 점수 (0.0-1.0)"
    )
    content_quality: float = Field(default=0.0, description="내용 품질 점수 (0.0-1.0)")
    readability_score: float = Field(default=0.0, description="가독성 점수 (0.0-1.0)")
    overall_quality: float = Field(default=0.0, description="전체 품질 점수 (0.0-1.0)")


class CompletenessCheck(BaseModel):
    """문서 완성도 체크 결과"""

    document_type: str = Field(default="OTHER", description="문서 타입")
    required_sections: list[str] = Field(default=[], description="필수 섹션 목록")
    found_sections: list[str] = Field(default=[], description="발견된 섹션 목록")
    missing_sections: list[str] = Field(default=[], description="누락된 섹션 목록")
    completeness_ratio: float = Field(default=0.0, description="완성도 비율 (0.0-1.0)")
    is_complete: bool = Field(default=False, description="완성 여부")


class DocumentAnalysisResponse(BaseModel):
    """문서 분석 응답 모델"""

    document_type: str = Field(default="OTHER", description="문서 타입")
    confidence_score: float = Field(default=0.0, description="신뢰도 점수 (0.0-1.0)")
    basic_info: BasicInfo = Field(default_factory=BasicInfo, description="기본 정보")
    structure_analysis: StructureAnalysis = Field(
        default_factory=StructureAnalysis, description="구조 분석"
    )
    quality_assessment: QualityAssessment = Field(
        default_factory=QualityAssessment, description="품질 평가"
    )
    key_entities: list[str] = Field(default=[], description="주요 엔티티 목록")
    completeness_check: CompletenessCheck = Field(
        default_factory=CompletenessCheck, description="완성도 체크"
    )
    quality_issues: list[str] = Field(default=[], description="품질 이슈 목록")
    recommended_improvements: list[str] = Field(default=[], description="추천 개선사항")
    processing_time: float = Field(default=0.0, description="처리 시간(초)")
    analyzed_at: str = Field(default="", description="분석 일시")
    analysis_options: dict[str, bool] = Field(
        default={}, description="사용된 분석 옵션"
    )
    error: str | None = Field(default=None, description="오류 메시지")


class MarkdownEnhancementRequest(BaseModel):
    """마크다운 품질 향상 요청 모델"""

    markdown_content: str = Field(..., description="향상시킬 마크다운 내용")
    enhancement_options: dict[str, bool] = Field(
        default={
            "normalize_headers": True,
            "clean_tables": True,
            "remove_noise": True,
            "improve_structure": True,
            "fix_formatting": True,
            "enhance_readability": True,
        },
        description="향상 옵션",
    )


class MarkdownEnhancementResponse(BaseModel):
    """마크다운 품질 향상 응답 모델"""

    enhanced_markdown: str = Field(..., description="향상된 마크다운 내용")
    original_length: int = Field(default=0, description="원본 길이")
    enhanced_length: int = Field(default=0, description="향상된 버전 길이")
    applied_enhancements: list[str] = Field(default=[], description="적용된 개선사항")
    quality_score: float = Field(default=0.0, description="품질 점수 (0.0-1.0)")
    ai_quality_score: float = Field(default=0.0, description="AI 품질 점수 (0.0-1.0)")
    improvement_summary: str = Field(default="", description="개선 요약")
    enhancement_options: dict[str, bool] = Field(
        default={}, description="사용된 향상 옵션"
    )
    processing_time: float = Field(default=0.0, description="처리 시간(초)")
    enhanced_at: str = Field(default="", description="향상 처리 일시")
    error: str | None = Field(default=None, description="오류 메시지")


class TemplateRecommendation(BaseModel):
    """템플릿 추천 항목"""

    template_id: str = Field(..., description="템플릿 ID")
    name: str = Field(..., description="템플릿 이름")
    description: str = Field(..., description="템플릿 설명")
    confidence_score: float = Field(..., description="신뢰도 점수 (0.0-1.0)")
    reason: str = Field(..., description="추천 이유")
    sections: list[str] = Field(default=[], description="템플릿 섹션 목록")


class TemplateRecommendationRequest(BaseModel):
    """템플릿 추천 요청 모델"""

    markdown_content: str = Field(..., description="분석할 마크다운 내용")
    document_analysis: DocumentAnalysisResponse | None = Field(
        default=None, description="문서 분석 결과 (선택사항)"
    )
    max_recommendations: int = Field(default=3, description="최대 추천 개수")


class TemplateRecommendationResponse(BaseModel):
    """템플릿 추천 응답 모델"""

    recommended_templates: list[TemplateRecommendation] = Field(
        default=[], description="추천 템플릿 목록"
    )
    template_mapping_suggestions: dict[str, dict[str, str]] = Field(
        default={}, description="템플릿 매핑 제안"
    )
    document_characteristics: list[str] = Field(default=[], description="문서 특성")
    confidence_summary: str = Field(default="", description="신뢰도 요약")
    recommendation_reasoning: str = Field(default="", description="추천 근거")
    processing_time: float = Field(default=0.0, description="처리 시간(초)")
    recommended_at: str = Field(default="", description="추천 일시")
    error: str | None = Field(default=None, description="오류 메시지")


class TemplateApplicationRequest(BaseModel):
    """템플릿 적용 요청 모델"""

    markdown_content: str = Field(..., description="원본 마크다운 내용")
    template_id: str = Field(..., description="적용할 템플릿 ID")
    mapping_suggestions: dict[str, str] | None = Field(
        default=None, description="섹션 매핑 제안"
    )
    custom_options: dict[str, Any] = Field(default={}, description="사용자 정의 옵션")


class TemplateApplicationResponse(BaseModel):
    """템플릿 적용 응답 모델"""

    applied_markdown: str = Field(..., description="템플릿이 적용된 마크다운")
    template_id: str = Field(..., description="적용된 템플릿 ID")
    template_name: str = Field(..., description="적용된 템플릿 이름")
    applied_sections: list[str] = Field(default=[], description="적용된 섹션 목록")
    missing_sections: list[str] = Field(default=[], description="누락된 섹션 목록")
    section_mapping: dict[str, str] = Field(
        default={}, description="실제 적용된 섹션 매핑"
    )
    application_issues: list[str] = Field(default=[], description="적용 중 발생한 이슈")
    quality_improvement: float = Field(default=0.0, description="품질 개선도")
    processing_time: float = Field(default=0.0, description="처리 시간(초)")
    applied_at: str = Field(default="", description="적용 일시")
    error: str | None = Field(default=None, description="오류 메시지")


class AIProcessingHealthCheck(BaseModel):
    """AI 처리 시스템 헬스체크 모델"""

    status: str = Field(..., description="전체 상태 (healthy/degraded/unhealthy)")
    ai_client_status: dict[str, Any] = Field(
        default={}, description="AI 클라이언트 상태"
    )
    document_analyzer_status: dict[str, Any] = Field(
        default={}, description="문서 분석기 상태"
    )
    markdown_enhancer_status: dict[str, Any] = Field(
        default={}, description="마크다운 향상기 상태"
    )
    template_recommender_status: dict[str, Any] = Field(
        default={}, description="템플릿 추천기 상태"
    )
    last_check_time: str = Field(default="", description="마지막 체크 시간")
    error_count: int = Field(default=0, description="오류 개수")
    warnings: list[str] = Field(default=[], description="경고 메시지")


class AIProcessingStats(BaseModel):
    """AI 처리 통계 모델"""

    total_analyses: int = Field(default=0, description="총 분석 횟수")
    total_enhancements: int = Field(default=0, description="총 향상 처리 횟수")
    total_recommendations: int = Field(default=0, description="총 추천 횟수")
    avg_processing_time: float = Field(default=0.0, description="평균 처리 시간")
    success_rate: float = Field(default=0.0, description="성공률")
    most_common_document_types: list[str] = Field(
        default=[], description="가장 흔한 문서 타입"
    )
    most_recommended_templates: list[str] = Field(
        default=[], description="가장 많이 추천된 템플릿"
    )
    last_updated: str = Field(default="", description="마지막 업데이트 시간")


# 편의를 위한 별칭들
AnalysisRequest = DocumentAnalysisRequest
AnalysisResponse = DocumentAnalysisResponse
EnhancementRequest = MarkdownEnhancementRequest
EnhancementResponse = MarkdownEnhancementResponse
RecommendationRequest = TemplateRecommendationRequest
RecommendationResponse = TemplateRecommendationResponse
ApplicationRequest = TemplateApplicationRequest
ApplicationResponse = TemplateApplicationResponse
