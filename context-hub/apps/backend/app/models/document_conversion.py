"""
Document conversion models
"""

from typing import Any

from pydantic import BaseModel, Field

# AI 처리 관련 모델 import
from .ai_processing import (
    DocumentAnalysisResponse,
    MarkdownEnhancementResponse,
    TemplateRecommendationResponse,
)


class ConversionRequest(BaseModel):
    """문서 변환 요청 모델"""

    convert_images: bool = True
    extract_metadata: bool = True
    # AI 처리 옵션 추가
    enable_ai_analysis: bool = Field(default=False, description="AI 분석 활성화")
    enable_ai_enhancement: bool = Field(
        default=False, description="AI 품질 향상 활성화"
    )
    enable_template_recommendation: bool = Field(
        default=False, description="템플릿 추천 활성화"
    )
    ai_processing_options: dict[str, Any] = Field(
        default={}, description="AI 처리 옵션"
    )


class ConversionResponse(BaseModel):
    """문서 변환 응답 모델"""

    markdown: str
    title: str
    metadata: dict[str, Any] | None = None
    original_filename: str
    file_size: int
    processing_time: float

    # AI 처리 결과 추가 (선택사항)
    ai_analysis: DocumentAnalysisResponse | None = Field(
        default=None, description="AI 문서 분석 결과"
    )
    enhanced_markdown: str | None = Field(
        default=None, description="AI로 향상된 마크다운"
    )
    enhancement_result: MarkdownEnhancementResponse | None = Field(
        default=None, description="마크다운 향상 처리 결과"
    )
    template_recommendations: TemplateRecommendationResponse | None = Field(
        default=None, description="템플릿 추천 결과"
    )
    ai_processing_time: float | None = Field(
        default=None, description="AI 처리 시간(초)"
    )
    ai_processing_summary: str | None = Field(
        default=None, description="AI 처리 요약"
    )


class EnhancedConversionRequest(BaseModel):
    """향상된 문서 변환 요청 모델 (AI 처리 포함)"""

    # 기본 변환 옵션
    convert_images: bool = True
    extract_metadata: bool = True

    # AI 분석 옵션
    ai_analysis_options: dict[str, bool] = Field(
        default={
            "analyze_structure": True,
            "detect_type": True,
            "assess_quality": True,
            "extract_entities": True,
            "check_completeness": True,
        },
        description="AI 분석 옵션",
    )

    # AI 향상 옵션
    ai_enhancement_options: dict[str, bool] = Field(
        default={
            "normalize_headers": True,
            "clean_tables": True,
            "remove_noise": True,
            "improve_structure": True,
            "fix_formatting": True,
            "enhance_readability": True,
        },
        description="AI 향상 옵션",
    )

    # 템플릿 추천 옵션
    template_recommendation_options: dict[str, Any] = Field(
        default={"max_recommendations": 3, "include_mapping": True},
        description="템플릿 추천 옵션",
    )


class SupportedFormatsResponse(BaseModel):
    """지원되는 파일 형식 응답 모델"""

    extensions: list[str]
    mime_types: list[str]
    max_file_size: int
    max_file_size_mb: int

    # AI 처리 지원 정보 추가
    ai_features_available: bool = Field(
        default=False, description="AI 기능 사용 가능 여부"
    )
    supported_ai_providers: list[str] = Field(
        default=[], description="지원되는 AI 프로바이더"
    )


class HealthCheckResponse(BaseModel):
    """헬스체크 응답 모델"""

    status: str
    service: str
    version: str | None = None
    supported_formats: int | None = None
    error: str | None = None

    # AI 시스템 상태 추가
    ai_system_status: dict[str, Any] | None = Field(
        default=None, description="AI 시스템 상태"
    )
    ai_features_available: bool = Field(
        default=False, description="AI 기능 사용 가능 여부"
    )


class DocumentProcessingTask(BaseModel):
    """문서 처리 작업 모델"""

    task_id: str = Field(..., description="작업 ID")
    original_filename: str = Field(..., description="원본 파일명")
    status: str = Field(
        ..., description="처리 상태 (pending/processing/completed/failed)"
    )
    conversion_result: ConversionResponse | None = Field(
        default=None, description="변환 결과"
    )
    ai_processing_enabled: bool = Field(
        default=False, description="AI 처리 활성화 여부"
    )
    created_at: str = Field(..., description="생성 시간")
    updated_at: str = Field(..., description="수정 시간")
    completed_at: str | None = Field(default=None, description="완료 시간")
    error_message: str | None = Field(default=None, description="오류 메시지")
    processing_stages: list[str] = Field(default=[], description="처리 단계 목록")
    current_stage: str | None = Field(default=None, description="현재 처리 단계")
