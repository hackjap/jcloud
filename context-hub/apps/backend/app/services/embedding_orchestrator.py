"""
Embedding orchestration service

Coordinates background embedding jobs and updates embedding status on Context.

This layer intentionally separates:
- Status persistence (SQLAlchemy session lifecycle)
- Vectorization (rag_service using LlamaIndex)
"""

from __future__ import annotations

from datetime import UTC, datetime
from typing import Any
from uuid import UUID

from sqlalchemy.orm import Session

from app.core.database import SessionLocal
from app.crud.context import context_crud
from app.models.context import Context
from app.models.context_db import ContextDB
from app.services.rag.llamaindex_service import rag_service


class EmbeddingOrchestrator:
    def __init__(self) -> None:
        self._crud = context_crud

    def _to_pydantic(self, db_obj: ContextDB) -> Context:
        # Minimal mapping; reuse Context.from_db to include embedding fields
        return Context.from_db(db_obj)

    async def embed_context_by_id(self, context_id: UUID) -> None:
        """Perform embedding with lifecycle updates for a single context.

        - Sets status to 'processing'
        - Calls rag_service.reembed_context (delete + insert)
        - On success: status 'success' with timestamp
        - On failure: status 'failed' with error message
        """
        db: Session | None = None
        try:
            db = SessionLocal()
            # Fetch latest context
            db_obj = self._crud.get(db=db, id=context_id)
            if not db_obj:
                return
            # Read current attempts before bumping to decide first-embed vs re-embed
            pre_attempts = db_obj.embedding_attempts or 0

            # Mark processing and optionally bump attempts
            self._crud.set_embedding_status(
                db,
                id=context_id,
                status="processing",
                error=None,
                increment_attempts=True,
            )

            context_payload: dict[str, Any] = self._to_pydantic(db_obj).model_dump()

            # First attempt → embed only (no delete log). Subsequent → re-embed (delete + insert)
            if pre_attempts == 0:
                await rag_service.embed_for_context(context=context_payload)
            else:
                await rag_service.reembed_context(context=context_payload)

            # Success
            self._crud.set_embedding_status(
                db,
                id=context_id,
                status="success",
                error=None,
                last_embedded_at=datetime.now(UTC),
            )
        except Exception as e:
            # Persist failure reason
            if db is None:
                db = SessionLocal()
            err = f"{e.__class__.__name__}: {e}"
            # Keep message concise; avoid dumping full traceback into DB
            self._crud.set_embedding_status(
                db,
                id=context_id,
                status="failed",
                error=err[:2048],
            )
        finally:
            if db is not None:
                db.close()


embedding_orchestrator = EmbeddingOrchestrator()
