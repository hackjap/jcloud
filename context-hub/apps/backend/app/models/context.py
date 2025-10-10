"""
Context model for Context Hub.

Defines the Pydantic models for MCP (Model Context Protocol) context data structures.
"""

from datetime import datetime
from typing import Any
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class ContextBase(BaseModel):
    """Base context model with common fields."""

    name: str = Field(..., min_length=1, max_length=255, description="Context name")
    description: str | None = Field(None, description="Context description")
    context_type: str = Field(..., description="Context type (document, session, user)")
    content: str | dict[str, Any] = Field(
        ..., description="Context content as string or JSON"
    )
    document_ids: list[UUID] = Field(
        default_factory=list, description="Related document IDs"
    )
    session_id: str | None = Field(
        None, max_length=255, description="Session ID for session-based contexts"
    )
    user_id: UUID | None = Field(None, description="User ID for user-specific contexts")
    version: str = Field(default="1.0.0", description="Context version")
    is_active: bool = Field(default=True, description="Whether context is active")
    metadata: dict[str, Any] = Field(
        default_factory=dict, description="Additional metadata"
    )
    token_count: int | None = Field(None, description="Number of tokens in content")
    # Embedding lifecycle (exposed as read-only in create/update models)
    embedding_status: str = Field(
        default="processing",
        description="Embedding job status (processing|success|failed)",
    )
    embedding_error: str | None = Field(
        default=None, description="Last embedding error message"
    )
    last_embedded_at: datetime | None = Field(
        default=None, description="Last embedding completion timestamp"
    )
    embedding_attempts: int = Field(
        default=0, description="Number of embedding attempts"
    )


class ContextCreate(ContextBase):
    """Model for creating a new context."""

    created_by: UUID | None = Field(None, description="User ID who created the context")
    workspace_id: UUID | None = Field(
        None, description="Workspace ID for workspace-scoped contexts"
    )
    # Prevent client from setting embedding fields on create
    embedding_status: str = Field(default="processing", exclude=True)
    embedding_error: str | None = Field(default=None, exclude=True)
    last_embedded_at: datetime | None = Field(default=None, exclude=True)
    embedding_attempts: int = Field(default=0, exclude=True)


class ContextUpdate(BaseModel):
    """
    기존 컨텍스트 수정을 위한 모델.
    """

    # 기본 컨텍스트 필드들
    name: str | None = Field(
        None, min_length=1, max_length=255, description="컨텍스트 이름"
    )
    description: str | None = Field(None, description="컨텍스트 설명")
    context_type: str | None = Field(
        None, description="컨텍스트 타입 (document, session, user)"
    )
    content: str | dict[str, Any] | None = Field(
        None, description="컨텍스트 내용 (문자열 또는 JSON 객체)"
    )
    document_ids: list[UUID] | None = Field(None, description="연결된 문서 ID 목록")
    session_id: str | None = Field(
        None, max_length=255, description="세션 기반 컨텍스트의 세션 ID"
    )
    user_id: UUID | None = Field(None, description="사용자별 컨텍스트의 사용자 ID")
    is_active: bool | None = Field(None, description="컨텍스트 활성화 상태")
    metadata: dict[str, Any] | None = Field(None, description="추가 메타데이터")
    token_count: int | None = Field(None, description="컨텐츠의 토큰 수")

    # 버전 관리 필드
    version: str | None = Field(
        None, description="새로운 버전 번호 (지정하지 않으면 자동으로 증가됨)"
    )

    # 감사 추적 필드
    updated_by: UUID | None = Field(
        None, description="수정한 사용자 ID (향후 인증 구현 시 사용)"
    )
    # Embedding fields are controlled server-side only
    embedding_status: str | None = Field(default=None, exclude=True)
    embedding_error: str | None = Field(default=None, exclude=True)
    last_embedded_at: datetime | None = Field(default=None, exclude=True)
    embedding_attempts: int | None = Field(default=None, exclude=True)


class Context(ContextBase):
    """Complete context model with all fields."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID = Field(..., description="Context ID")
    created_at: datetime = Field(..., description="Creation timestamp")
    updated_at: datetime = Field(..., description="Last update timestamp")
    created_by: UUID | None = Field(None, description="User ID who created the context")
    updated_by: UUID | None = Field(
        None, description="User ID who last updated the context"
    )

    @classmethod
    def from_db(cls, db_context):
        """Create Context from ContextDB with proper metadata field mapping."""
        context_data = {
            "id": db_context.id,
            "name": db_context.name,
            "description": db_context.description,
            "context_type": db_context.context_type,
            "content": db_context.content,
            "document_ids": db_context.document_ids,
            "session_id": db_context.session_id,
            "user_id": db_context.user_id,
            "version": db_context.version,
            "is_active": db_context.is_active,
            "metadata": db_context.context_metadata
            or {},  # Map context_metadata to metadata
            "token_count": db_context.token_count,
            "embedding_status": getattr(db_context, "embedding_status", "processing"),
            "embedding_error": getattr(db_context, "embedding_error", None),
            "last_embedded_at": getattr(db_context, "last_embedded_at", None),
            "embedding_attempts": getattr(db_context, "embedding_attempts", 0),
            "created_at": db_context.created_at,
            "updated_at": db_context.updated_at,
            "created_by": db_context.created_by,
            "updated_by": db_context.updated_by,
        }
        return cls(**context_data)


class ContextList(BaseModel):
    """Model for context list response."""

    contexts: list[Context] = Field(..., description="List of contexts")
    total: int = Field(..., description="Total number of contexts")
    page: int = Field(..., description="Current page number")
    size: int = Field(..., description="Page size")
    has_next: bool = Field(..., description="Whether there are more pages")


class ContextSearch(BaseModel):
    """Model for context search parameters."""

    query: str | None = Field(None, description="Search query")
    context_type: str | None = Field(None, description="Filter by context type")
    session_id: str | None = Field(None, description="Filter by session ID")
    user_id: UUID | None = Field(None, description="Filter by user ID")
    is_active: bool | None = Field(None, description="Filter by active status")
    document_ids: list[UUID] | None = Field(None, description="Filter by document IDs")
    page: int = Field(default=1, ge=1, description="Page number")
    size: int = Field(default=20, ge=1, le=100, description="Page size")


class ContextSnapshot(BaseModel):
    """Model for context snapshot (MCP protocol)."""

    context_id: UUID = Field(..., description="Context ID")
    snapshot_data: dict[str, Any] = Field(..., description="Snapshot data")
    created_at: datetime = Field(..., description="Snapshot creation timestamp")
    version: str = Field(..., description="Snapshot version")


class MCPContextRequest(BaseModel):
    """Model for MCP context request."""

    context_id: UUID | None = Field(None, description="Specific context ID")
    context_type: str | None = Field(None, description="Context type filter")
    session_id: str | None = Field(None, description="Session ID")
    user_id: UUID | None = Field(None, description="User ID")
    include_inactive: bool = Field(
        default=False, description="Include inactive contexts"
    )


class MCPContextResponse(BaseModel):
    """Model for MCP context response."""

    contexts: list[Context] = Field(..., description="List of contexts")
    total_count: int = Field(..., description="Total number of contexts")
    response_time_ms: int = Field(..., description="Response time in milliseconds")
