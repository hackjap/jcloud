"""Context service layer for optimized operations."""

import time
from uuid import UUID

from fastapi import Request
from sqlalchemy.orm import Session

from app.core.exceptions import AlreadyExistsError, ContextNotFoundError
from app.crud.audit import audit_crud
from app.crud.context import context_crud
from app.crud.workspace_mapping import workspace_mapping
from app.models.audit import AuditLogCreate
from app.models.context import Context, ContextCreate
from app.models.context_db import ContextDB


class ContextService:
    """Service layer for context operations with optimization and audit logging."""

    def __init__(self):
        self.context_crud = context_crud
        self.audit_crud = audit_crud

    async def get_context_optimized(
        self,
        db: Session,
        context_id: UUID,
        request: Request | None = None,
        user_id: UUID | None = None,
    ) -> Context:
        """
        Optimized context retrieval with audit logging.

        Optimized for 1-second response time requirement.
        Logs all context access for audit trail.

        Args:
            db: Database session
            context_id: Context ID to retrieve
            request: FastAPI request object for extracting IP and user agent
            user_id: User ID for audit logging

        Returns:
            Context: Retrieved context

        Raises:
            ContextNotFoundError: If context not found
        """
        start_time = time.time()

        # Optimized query with specific fields and no joins initially
        db_context = self.context_crud.get(db=db, id=context_id)

        if not db_context:
            # Log failed access attempt
            await self._log_context_access(
                db=db,
                context_id=context_id,
                action="read_failed",
                request=request,
                user_id=user_id,
                response_time_ms=int((time.time() - start_time) * 1000),
            )
            raise ContextNotFoundError(str(context_id))

        # Convert to Pydantic model
        context = self._convert_db_to_pydantic(db_context)

        # Log successful access
        response_time_ms = int((time.time() - start_time) * 1000)
        await self._log_context_access(
            db=db,
            context_id=context_id,
            action="read_success",
            request=request,
            user_id=user_id,
            response_time_ms=response_time_ms,
            context_data={"name": context.name, "type": context.context_type},
        )

        return context

    def _convert_db_to_pydantic(self, db_context: ContextDB) -> Context:
        """Convert SQLAlchemy model to Pydantic model."""

        # Normalize legacy embedding statuses
        def _norm(v: str | None) -> str:
            if not v:
                return "processing"
            vv = str(v).lower()
            if vv == "pending":
                return "processing"
            if vv == "completed":
                return "success"
            return vv if vv in {"processing", "success", "failed"} else "processing"

        return Context(
            id=db_context.id,
            name=db_context.name,
            description=db_context.description,
            context_type=db_context.context_type,
            content=db_context.content,
            document_ids=db_context.document_ids or [],
            session_id=db_context.session_id,
            user_id=db_context.user_id,
            version=db_context.version,
            is_active=db_context.is_active,
            metadata=db_context.context_metadata or {},
            token_count=db_context.token_count,
            embedding_status=_norm(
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

    async def _log_context_access(
        self,
        db: Session,
        context_id: UUID,
        action: str,
        request: Request | None = None,
        user_id: UUID | None = None,
        response_time_ms: int | None = None,
        context_data: dict | None = None,
    ):
        """
        Log context access for audit trail.

        Args:
            db: Database session
            context_id: Context ID that was accessed
            action: Action performed (read_success, read_failed)
            request: FastAPI request object
            user_id: User ID
            response_time_ms: Response time in milliseconds
            context_data: Additional context data to log
        """
        try:
            # Extract IP and user agent from request
            ip_address = None
            user_agent = None

            if request:
                ip_address = request.client.host if request.client else None
                user_agent = request.headers.get("user-agent")

            # Prepare audit data
            audit_data = {
                "context_id": str(context_id),
                "response_time_ms": response_time_ms,
            }

            if context_data:
                audit_data.update(context_data)

            # Create audit log entry
            audit_entry = AuditLogCreate(
                action=action,
                table_name="contexts",
                record_id=context_id,
                old_values=None,
                new_values=audit_data,
                user_id=user_id,
                ip_address=ip_address,
                user_agent=user_agent,
            )

            self.audit_crud.create(db=db, obj_in=audit_entry)
        except Exception:
            # Don't fail the main operation if audit logging fails
            # In production, you might want to log this error separately
            pass

    def create_context_in_workspace(
        self, db: Session, *, obj_in: ContextCreate, workspace_id: UUID
    ) -> ContextDB:
        """워크스페이스별로 컨텍스트를 생성합니다."""
        # 워크스페이스별 중복 검사 (document 타입만)
        if obj_in.context_type == "document":
            existing = context_crud.get_by_name_in_workspace(
                db, name=obj_in.name, workspace_id=workspace_id
            )
            if existing:
                raise AlreadyExistsError(
                    f"Context with name '{obj_in.name}' already exists in this workspace"
                )

        # 컨텍스트 생성 (전역 중복 검사 건너뜀)
        context = context_crud.create(db, obj_in=obj_in, skip_duplicate_check=True)

        # 워크스페이스에 매핑
        workspace_mapping.add_context_to_workspace(
            db, workspace_id=workspace_id, context_id=context.id
        )

        return context


# Create a global instance
context_service = ContextService()
