"""EmbeddingOrchestrator 단위 테스트."""

from __future__ import annotations

from datetime import datetime, timezone
from types import SimpleNamespace
from uuid import uuid4
from unittest.mock import AsyncMock, MagicMock

import pytest

from app.services.embedding_orchestrator import EmbeddingOrchestrator


def _build_db_context(context_id, attempts: int) -> SimpleNamespace:
    now = datetime.now(timezone.utc)
    return SimpleNamespace(
        id=context_id,
        name='Context',
        description='desc',
        context_type='document',
        content={'text': 'sample'},
        document_ids=[],
        session_id=None,
        user_id=None,
        version='1.0',
        is_active=True,
        context_metadata={},
        token_count=0,
        embedding_status='processing',
        embedding_error=None,
        last_embedded_at=None,
        embedding_attempts=attempts,
        created_at=now,
        updated_at=now,
        created_by=None,
        updated_by=None,
    )


@pytest.mark.asyncio
async def test_embed_context_success(monkeypatch):
    orchestrator = EmbeddingOrchestrator()
    mock_session = MagicMock()
    mock_session.close = MagicMock()
    monkeypatch.setattr('app.services.embedding_orchestrator.SessionLocal', lambda: mock_session)

    context_id = uuid4()
    db_obj = _build_db_context(context_id, attempts=0)

    mock_crud = MagicMock()
    mock_crud.get.return_value = db_obj
    orchestrator._crud = mock_crud

    embed_mock = AsyncMock()
    reembed_mock = AsyncMock()
    monkeypatch.setattr('app.services.embedding_orchestrator.rag_service.embed_for_context', embed_mock)
    monkeypatch.setattr('app.services.embedding_orchestrator.rag_service.reembed_context', reembed_mock)

    await orchestrator.embed_context_by_id(context_id)

    assert embed_mock.await_count == 1
    reembed_mock.assert_not_called()

    processing_call = mock_crud.set_embedding_status.call_args_list[0]
    assert processing_call.kwargs['id'] == context_id
    assert processing_call.kwargs['status'] == 'processing'
    assert processing_call.kwargs['increment_attempts'] is True

    success_call = mock_crud.set_embedding_status.call_args_list[-1]
    assert success_call.kwargs['status'] == 'success'
    assert mock_session.close.called


@pytest.mark.asyncio
async def test_embed_context_failure_sets_error(monkeypatch):
    orchestrator = EmbeddingOrchestrator()
    mock_session = MagicMock()
    mock_session.close = MagicMock()
    monkeypatch.setattr('app.services.embedding_orchestrator.SessionLocal', lambda: mock_session)

    context_id = uuid4()
    db_obj = _build_db_context(context_id, attempts=1)

    mock_crud = MagicMock()
    mock_crud.get.return_value = db_obj
    orchestrator._crud = mock_crud

    embed_first = AsyncMock()
    embed_mock = AsyncMock(side_effect=RuntimeError('embedding failed'))
    monkeypatch.setattr('app.services.embedding_orchestrator.rag_service.embed_for_context', embed_first)
    monkeypatch.setattr('app.services.embedding_orchestrator.rag_service.reembed_context', embed_mock)

    await orchestrator.embed_context_by_id(context_id)

    embed_first.assert_not_awaited()
    assert embed_mock.await_count == 1

    failed_call = mock_crud.set_embedding_status.call_args_list[-1]
    assert failed_call.kwargs['status'] == 'failed'
    assert 'RuntimeError' in failed_call.kwargs['error']
    assert mock_session.close.called
