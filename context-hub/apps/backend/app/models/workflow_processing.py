"""
Workflow processing models for n8n integration
"""

from datetime import datetime
from enum import Enum
from typing import Any

from pydantic import BaseModel, Field


class ProcessingStatus(str, Enum):
    """처리 상태 열거형"""

    PENDING = "pending"  # 요청 전송됨, 처리 대기 중
    PROCESSING = "processing"  # n8n에서 처리 중
    COMPLETED = "completed"  # 처리 완료
    FAILED = "failed"  # 처리 실패
    TIMEOUT = "timeout"  # 처리 시간 초과


class WorkflowProcessingRequest(BaseModel):
    """워크플로우 처리 요청 모델"""

    filename: str = Field(description="원본 파일명")
    title: str = Field(description="문서 제목")
    markdown: str = Field(description="전처리된 마크다운 콘텐츠")
    processing_time: float | None = Field(
        default=None, description="초기 변환 처리 시간"
    )
    file_size: int | None = Field(default=None, description="파일 크기")
    metadata: dict[str, Any] | None = Field(
        default=None, description="추가 메타데이터"
    )


class WorkflowProcessingRecord(BaseModel):
    """워크플로우 처리 레코드 모델"""

    id: str = Field(description="고유 처리 ID (UUID)")
    status: ProcessingStatus = Field(
        default=ProcessingStatus.PENDING, description="처리 상태"
    )

    # 입력 데이터
    request_data: WorkflowProcessingRequest = Field(description="요청 데이터")

    # 시간 정보
    created_at: datetime = Field(
        default_factory=datetime.now, description="요청 생성 시간"
    )
    sent_to_workflow_at: datetime | None = Field(
        default=None, description="워크플로우 전송 시간"
    )
    completed_at: datetime | None = Field(default=None, description="처리 완료 시간")

    # 결과 데이터
    result_data: dict[str, Any] | None = Field(
        default=None, description="처리 결과 데이터"
    )
    error_message: str | None = Field(default=None, description="오류 메시지")

    # 처리 통계
    workflow_processing_time: float | None = Field(
        default=None, description="워크플로우 처리 시간(초)"
    )
    total_processing_time: float | None = Field(
        default=None, description="전체 처리 시간(초)"
    )

    class Config:
        use_enum_values = True


class WorkflowResultResponse(BaseModel):
    """n8n에서 받는 결과 응답 모델"""

    processing_id: str = Field(description="처리 ID")
    status: str = Field(description="처리 상태")
    result: dict[str, Any] | None = Field(default=None, description="처리 결과")
    error: str | None = Field(default=None, description="오류 메시지")
    processing_time: float | None = Field(default=None, description="처리 시간")
    timestamp: str | None = Field(default=None, description="완료 시간")


class ProcessingStatusResponse(BaseModel):
    """처리 상태 조회 응답 모델"""

    id: str = Field(description="처리 ID")
    status: ProcessingStatus = Field(description="현재 상태")
    created_at: datetime = Field(description="요청 생성 시간")
    completed_at: datetime | None = Field(default=None, description="처리 완료 시간")
    progress_percentage: int | None = Field(
        default=None, description="진행률 (0-100)"
    )
    estimated_completion_time: datetime | None = Field(
        default=None, description="예상 완료 시간"
    )
    result_data: dict[str, Any] | None = Field(
        default=None, description="결과 데이터 (완료시)"
    )
    error_message: str | None = Field(
        default=None, description="오류 메시지 (실패시)"
    )

    class Config:
        use_enum_values = True


class ProcessingListResponse(BaseModel):
    """처리 목록 조회 응답 모델"""

    total: int = Field(description="전체 처리 개수")
    items: list[ProcessingStatusResponse] = Field(description="처리 목록")
    page: int = Field(default=1, description="현재 페이지")
    size: int = Field(default=20, description="페이지 크기")
