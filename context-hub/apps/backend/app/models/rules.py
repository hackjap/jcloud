"""
Rules init model for Context Hub.

Defines the Pydantic models for rules init API.
"""

from pathlib import Path
from typing import Any

from pydantic import BaseModel, Field, field_validator


class RulesInitRequest(BaseModel):
    """Request model for rules init API."""

    file_name: str = Field(
        ...,
        min_length=1,
        max_length=255,
        description="파일명 (예: contexthub__mcp_rule.mdc)",
    )
    content: str = Field(..., min_length=1, description="파일 내용")
    path: str = Field(
        default=".cursor/rules", description="파일 생성 경로 (기본값: .cursor/rules)"
    )
    overwrite: bool = Field(
        default=False, description="기존 파일 덮어쓰기 허용 (기본값: False)"
    )
    project_root: str | None = Field(
        default=None, description="프로젝트 루트 디렉토리 (기본값: 현재 작업 디렉토리)"
    )

    @field_validator("file_name")
    @classmethod
    def validate_file_name(cls, v: str) -> str:
        """파일명 유효성 검증"""
        # 위험한 문자 제거
        forbidden_chars = ["/", "\\", "..", "<", ">", ":", '"', "|", "?", "*"]
        for char in forbidden_chars:
            if char in v:
                raise ValueError(
                    f"파일명에 허용되지 않은 문자가 포함되어 있습니다: {char}"
                )
        return v

    @field_validator("path")
    @classmethod
    def validate_path(cls, v: str) -> str:
        """경로 유효성 검증 - Path traversal 방지"""
        # 상대 경로만 허용, 절대 경로 금지
        if Path(v).is_absolute():
            raise ValueError("절대 경로는 허용되지 않습니다")

        # .. 포함 경로 금지 (상위 디렉토리 접근 방지)
        if ".." in v:
            raise ValueError("상위 디렉토리 접근은 허용되지 않습니다")

        # .cursor/rules로 시작하는 경로만 허용
        normalized_path = Path(v).as_posix()
        if not normalized_path.startswith(".cursor/rules"):
            raise ValueError("파일 생성은 .cursor/rules 디렉토리에서만 허용됩니다")

        return v


class RulesInitResponse(BaseModel):
    """Response model for rules init API."""

    success: bool = Field(..., description="성공 여부")
    message: str = Field(..., description="응답 메시지")
    file_path: str | None = Field(None, description="생성된 파일 경로")
    metadata: dict[str, Any] = Field(default_factory=dict, description="추가 정보")
