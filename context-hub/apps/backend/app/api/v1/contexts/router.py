"""
API router for Context management endpoints.

Provides REST API endpoints for creating, reading, updating, and deleting contexts.
Implements MCP (Model Context Protocol) specification.
"""

import asyncio
import json
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.exceptions import ContextNotFoundError
from app.crud.context import context_crud
from app.crud.project import project
from app.crud.project_context import project_context
from app.models.context import (
    Context,
    ContextCreate,
    ContextList,
    ContextSearch,
    ContextUpdate,
)
from app.models.context_db import ContextDB
from app.models.project import Project
from app.services.context_service import context_service
from app.services.embedding_orchestrator import embedding_orchestrator
from app.services.rag.llamaindex_service import rag_service

router = APIRouter()


def normalize_content(content: any) -> dict[str, any]:
    """
    Normalize content field to ensure it's a valid dictionary.

    Args:
        content: Content value from database (can be dict, str, or other types)

    Returns:
        dict: Normalized content as dictionary
    """
    if isinstance(content, dict):
        return content
    elif isinstance(content, str):
        # Try to parse as JSON first
        try:
            parsed = json.loads(content)
            if isinstance(parsed, dict):
                return parsed
        except (json.JSONDecodeError, TypeError):
            pass

        # If not valid JSON or not a dict, wrap the string content
        return {
            "content_type": "markdown" if content.strip().startswith("#") else "text",
            "raw_content": content,
            "text": content,  # 프론트엔드 호환성을 위해 text 필드도 추가
            "description": "Legacy content format - migrated from string to dict",
        }
    elif content is None:
        return {}
    else:
        # For other types, convert to string and wrap
        return {
            "content_type": "unknown",
            "raw_content": str(content),
            "text": str(content),  # 프론트엔드 호환성을 위해 text 필드도 추가
            "description": f"Content converted from {type(content).__name__} to dict",
        }


def normalize_embedding_status(value: str | None) -> str:
    """Map legacy statuses to new 3-state values (processing|success|failed)."""
    if not value:
        return "processing"
    v = str(value).lower()
    if v == "pending":
        return "processing"
    if v == "completed":
        return "success"
    if v in {"processing", "success", "failed"}:
        return v
    return "processing"


def convert_db_to_pydantic(db_context: ContextDB) -> Context:
    """Convert SQLAlchemy model to Pydantic model with content normalization."""
    try:
        # Normalize content to ensure it's a valid dictionary
        normalized_content = normalize_content(db_context.content)

        return Context(
            id=db_context.id,
            name=db_context.name,
            description=db_context.description,
            context_type=db_context.context_type,
            content=normalized_content,
            document_ids=db_context.document_ids or [],
            session_id=db_context.session_id,
            user_id=db_context.user_id,
            version=db_context.version,
            is_active=db_context.is_active,
            metadata=db_context.context_metadata or {},
            token_count=db_context.token_count or 0,
            embedding_status=normalize_embedding_status(
                getattr(db_context, "embedding_status", "processing")
            ),
            embedding_error=getattr(db_context, "embedding_error", None),
            last_embedded_at=getattr(db_context, "last_embedded_at", None),
            embedding_attempts=getattr(db_context, "embedding_attempts", 0),
            created_at=db_context.created_at,
            updated_at=db_context.updated_at,
            created_by=db_context.created_by,
            updated_by=db_context.updated_by,
        )
    except Exception as e:
        # Log the error for debugging
        print(f"Error converting context {db_context.id}: {e}")
        print(f"Content type: {type(db_context.content)}")
        print(f"Content value: {db_context.content}")

        # Return context with safe fallback content
        return Context(
            id=db_context.id,
            name=db_context.name,
            description=db_context.description,
            context_type=db_context.context_type,
            content={
                "error": "Content conversion failed",
                "original_type": str(type(db_context.content)),
            },
            document_ids=db_context.document_ids or [],
            session_id=db_context.session_id,
            user_id=db_context.user_id,
            version=db_context.version,
            is_active=db_context.is_active,
            metadata=db_context.context_metadata or {},
            embedding_status=normalize_embedding_status(
                getattr(db_context, "embedding_status", "processing")
            ),
            embedding_error=getattr(db_context, "embedding_error", None),
            last_embedded_at=getattr(db_context, "last_embedded_at", None),
            embedding_attempts=getattr(db_context, "embedding_attempts", 0),
            created_at=db_context.created_at,
            updated_at=db_context.updated_at,
            created_by=db_context.created_by,
            updated_by=db_context.updated_by,
        )


# @router.post("/", response_model=Context, status_code=status.HTTP_201_CREATED)
@router.post("", response_model=Context, status_code=status.HTTP_201_CREATED)
async def create_context(
    *, db: Session = Depends(get_db), context_in: ContextCreate
) -> Context:
    """
    새로운 컨텍스트를 생성합니다.

    강화된 유효성 검증과 비즈니스 규칙 검사를 통해 새로운 컨텍스트를 생성합니다.
    중복 방지, 데이터 무결성 검증, 컨텐츠 크기 제한 등이 적용됩니다.

    Args:
        context_in: 생성할 컨텍스트 데이터
        db: 데이터베이스 세션

    Returns:
        Context: 생성된 컨텍스트 데이터

    Raises:
        400: 유효성 검증 실패, 중복 데이터, 또는 비즈니스 규칙 위반
        500: 서버 내부 오류

    Business Rules:
        - 세션 기반 컨텍스트는 session_id 필수
        - 사용자 기반 컨텍스트는 user_id 필수
        - 컨텐츠 크기는 1MB 이하
        - 메타데이터는 64KB 이하, 5레벨 이하 중첩
        - 동일 이름+타입+버전 조합 중복 불허
        - 문서 ID는 최대 100개까지
    """
    try:
        # 1. 워크스페이스 정보가 있으면 워크스페이스별 생성, 없으면 기존 방식
        if context_in.workspace_id:
            # 워크스페이스별 생성 (중복 검사 포함)
            db_context = context_service.create_context_in_workspace(
                db, obj_in=context_in, workspace_id=context_in.workspace_id
            )
        else:
            # 기존 방식 (전역 중복 검사)
            db_context = context_crud.create(db=db, obj_in=context_in)

        # 2. 성공적으로 생성된 컨텍스트 반환 (우선 응답)
        created_context = convert_db_to_pydantic(db_context)

        # 3. 임베딩은 별도 엔드포인트/워커에서 처리 (완전 분리)
        # 생성 API는 상태를 pending으로 둔 채 즉시 응답합니다.

        return created_context

    except ValueError as validation_error:
        # 3. Pydantic 또는 비즈니스 규칙 검증 오류 처리
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Validation error: {str(validation_error)}",
        )
    except Exception as e:
        # 4. 기타 예상치 못한 오류 처리
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to create context: {str(e)}",
        )


@router.get("/{context_id}", response_model=Context)
async def get_context(
    context_id: UUID, request: Request, db: Session = Depends(get_db)
) -> Context:
    """
    Get a context by ID (MCP-optimized endpoint).

    Retrieves a specific context by its UUID with optimization for 1-second response time.
    Includes audit logging for all access attempts.
    """
    try:
        # Set timeout for 1-second response requirement
        context = await asyncio.wait_for(
            context_service.get_context_optimized(
                db=db,
                context_id=context_id,
                request=request,
                user_id=None,  # Will be populated when auth is implemented
            ),
            timeout=1.0,
        )
        return context
    except TimeoutError:
        raise HTTPException(
            status_code=status.HTTP_408_REQUEST_TIMEOUT,
            detail="Context retrieval timed out (>1 second)",
        )
    except ContextNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Context not found"
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to retrieve context: {str(e)}",
        )


@router.get("", response_model=ContextList)
async def list_contexts(
    skip: int = Query(0, ge=0, description="Number of contexts to skip"),
    limit: int = Query(20, ge=1, le=100, description="Number of contexts to return"),
    context_type: str | None = Query(None, description="Filter by context type"),
    session_id: str | None = Query(None, description="Filter by session ID"),
    user_id: UUID | None = Query(None, description="Filter by user ID"),
    is_active: bool | None = Query(None, description="Filter by active status"),
    document_ids: list[UUID] | None = Query(None, description="Filter by document IDs"),
    tags: str | None = Query(None, description="Filter by tags (comma-separated)"),
    version: str | None = Query(None, description="Filter by version"),
    team: str | None = Query(None, description="Filter by team"),
    db: Session = Depends(get_db),
) -> ContextList:
    """
    List contexts with optional filtering.

    Retrieves a paginated list of contexts with optional filtering by various criteria.
    Supports filtering by tags, version, team, and other metadata.
    """
    try:
        # Parse tags filter
        tags_list = None
        if tags:
            tags_list = [tag.strip() for tag in tags.split(",") if tag.strip()]

        # Create filter parameters
        filter_params = {
            "skip": skip,
            "limit": limit,
            "context_type": context_type,
            "session_id": session_id,
            "user_id": user_id,
            "is_active": is_active,
            "document_ids": document_ids,
            "tags": tags_list,
            "version": version,
            "team": team,
        }

        # Remove None values
        filter_params = {k: v for k, v in filter_params.items() if v is not None}

        contexts, total, has_next = context_crud.get_multi_with_filters(
            db=db, **filter_params
        )

        return ContextList(
            contexts=[convert_db_to_pydantic(context) for context in contexts],
            total=total,
            page=skip // limit + 1,
            size=limit,
            has_next=has_next,
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to list contexts: {str(e)}",
        )


@router.post("/search", response_model=list[Context])
async def search_contexts(
    search_params: ContextSearch, db: Session = Depends(get_db)
) -> list[Context]:
    """
    Search contexts by text query.

    Searches contexts by name and description using the provided query.
    """
    try:
        if search_params.query:
            db_contexts = context_crud.search(
                db=db,
                query_text=search_params.query,
                skip=(search_params.page - 1) * search_params.size,
                limit=search_params.size,
                context_type=search_params.context_type,
                is_active=search_params.is_active,
            )
        else:
            db_contexts = context_crud.get_multi(
                db=db,
                skip=(search_params.page - 1) * search_params.size,
                limit=search_params.size,
                context_type=search_params.context_type,
                session_id=search_params.session_id,
                user_id=search_params.user_id,
                is_active=search_params.is_active,
                document_ids=search_params.document_ids,
            )

        return [convert_db_to_pydantic(ctx) for ctx in db_contexts]
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to search contexts: {str(e)}",
        )


@router.put("/{context_id}", response_model=Context)
async def update_context(
    context_id: UUID, context_update: ContextUpdate, db: Session = Depends(get_db)
) -> Context:
    """
    기존 컨텍스트를 업데이트합니다 (낙관적 락 지원).

    이 엔드포인트는 낙관적 락(Optimistic Locking)을 사용하여 동시성 제어를 제공합니다.
    클라이언트는 반드시 current_version 필드에 알고 있는 현재 버전을 포함해야 하며,
    다른 사용자가 이미 수정한 경우 409 Conflict 오류가 반환됩니다.

    Args:
        context_id: 수정할 컨텍스트의 UUID
        context_update: 수정 데이터 (current_version 필드 필수)
        db: 데이터베이스 세션

    Returns:
        Context: 업데이트된 컨텍스트 데이터

    Raises:
        404: 컨텍스트를 찾을 수 없음
        409: 버전 충돌 (다른 사용자가 이미 수정함)
        400: 유효성 검증 실패 또는 기타 클라이언트 오류
        500: 서버 내부 오류
    """
    # 1. 컨텍스트 존재 여부 확인
    db_context = context_crud.get(db=db, id=context_id)
    if not db_context:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Context with ID {context_id} not found",
        )

    try:
        # 2. 낙관적 락을 사용한 업데이트 수행
        updated_context = context_crud.update(
            db=db, db_obj=db_context, obj_in=context_update
        )

        # 3. 성공적으로 업데이트된 경우 결과 반환
        updated = convert_db_to_pydantic(updated_context)

        return updated

    except ValueError as validation_error:
        # 4. 유효성 검증 오류 처리
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Validation error: {str(validation_error)}",
        )
    except Exception as e:
        # 6. 기타 예상치 못한 오류 처리
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to update context: {str(e)}",
        )


@router.delete("/{context_id}", response_model=Context)
async def delete_context(context_id: UUID, db: Session = Depends(get_db)) -> Context:
    """
    Delete a context.

    Deletes a context by ID and schedules deletion of related embeddings.
    """
    try:
        deleted_context = context_crud.delete(db=db, id=context_id)
        ctx = convert_db_to_pydantic(deleted_context)

        # Always delete related embeddings (fire-and-forget)
        try:
            asyncio.create_task(
                rag_service.delete_embeddings_by_context_id(str(ctx.id))
            )
        except Exception as e:
            print(f"[RAG] Failed to schedule embedding delete on context delete: {e}")

        return ctx
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to delete context: {str(e)}",
        )


@router.get("/{context_id}/project", response_model=Project | None)
async def get_project_for_context(
    context_id: UUID, db: Session = Depends(get_db)
) -> Project | None:
    """
    Get the project associated with a specific context.

    Retrieves the project that contains the given context ID.
    Returns 404 if the context is not found, or null if not associated with any project.
    """
    # First check if the context exists
    context_exists = context_crud.get(db=db, id=context_id)
    if not context_exists:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Context not found"
        )

    try:
        # Get the project ID for this context
        project_id = project_context.get_project_for_context(
            db=db, context_id=context_id
        )

        if not project_id:
            # Return null instead of 404 for unmapped contexts
            return None

        # Get the project details
        db_project = project.get(db=db, id=project_id)
        if not db_project:
            # This shouldn't happen due to foreign key constraints, but handle gracefully
            return None

        # Convert SQLAlchemy model to Pydantic model
        return Project.model_validate(db_project)

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to retrieve project for context: {str(e)}",
        )


@router.post("/{context_id}/embed", status_code=status.HTTP_202_ACCEPTED)
async def trigger_embedding(context_id: UUID, db: Session = Depends(get_db)):
    """
    수동 임베딩(재처리) 트리거 엔드포인트.

    - 즉시 상태를 'processing'으로 전환하고 비동기 작업을 예약합니다.
    - 클라이언트는 별도의 상태 조회 엔드포인트로 진행 상황을 확인할 수 있습니다.
    """
    # 존재 확인
    db_context = context_crud.get(db=db, id=context_id)
    if not db_context:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Context not found"
        )

    try:
        context_crud.set_embedding_status(
            db, id=context_id, status="processing", error=None
        )
        asyncio.create_task(embedding_orchestrator.embed_context_by_id(context_id))
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to schedule embedding: {e}",
        )
    return {"context_id": str(context_id), "scheduled": True}


@router.get("/{context_id}/embedding-status")
async def get_embedding_status(
    context_id: UUID,
    db: Session = Depends(get_db),
):
    """
    임베딩 상태 조회 엔드포인트.
    """
    db_context = context_crud.get(db=db, id=context_id)
    if not db_context:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Context not found"
        )
    return {
        "context_id": str(db_context.id),
        "status": normalize_embedding_status(
            getattr(db_context, "embedding_status", "processing")
        ),
        "error": getattr(db_context, "embedding_error", None),
        "last_embedded_at": getattr(db_context, "last_embedded_at", None),
        "attempts": getattr(db_context, "embedding_attempts", 0),
    }


@router.delete("/{context_id}/embeddings")
async def delete_embeddings(
    context_id: UUID,
    db: Session = Depends(get_db),
):
    """
    해당 컨텍스트의 임베딩 벡터를 삭제합니다 (수동 분리 동작).

    - 컨텍스트 삭제와 분리되어 있으며, 필요 시 명시적으로 호출합니다.
    - 성공 시 삭제된 행 수를 반환합니다.
    """
    # 컨텍스트 존재 확인 (친절한 오류 메시지)
    db_context = context_crud.get(db=db, id=context_id)
    if not db_context:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Context not found"
        )

    try:
        deleted = await rag_service.delete_embeddings_by_context_id(str(context_id))
        return {"context_id": str(context_id), "deleted": int(deleted)}
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to delete embeddings: {e}",
        )
