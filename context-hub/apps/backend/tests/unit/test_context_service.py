"""ContextService 동작에 대한 단위 테스트."""

import time
from uuid import uuid4
from unittest.mock import Mock, patch

import pytest

from app.core.exceptions import ContextNotFoundError
from app.services.context_service import context_service


@pytest.mark.asyncio
@patch('app.services.context_service.context_service._log_context_access')
@patch('app.services.context_service.context_service._convert_db_to_pydantic')
@patch('app.services.context_service.context_crud.get')
async def test_get_context_optimized_logs_success(mock_crud_get, mock_convert, mock_log):
    """정상 조회 시 감사 로그가 기록되고 변환된 컨텍스트를 반환한다."""
    mock_db = Mock()
    context_id = uuid4()

    mock_db_context = Mock()
    mock_db_context.id = context_id
    mock_crud_get.return_value = mock_db_context

    mock_context = Mock()
    mock_context.name = 'Test Context'
    mock_context.context_type = 'document'
    mock_convert.return_value = mock_context

    result = await context_service.get_context_optimized(
        db=mock_db,
        context_id=context_id,
        request=None,
        user_id=None,
    )

    assert result is mock_context
    mock_log.assert_called_once()
    assert mock_log.call_args.kwargs['action'] == 'read_success'
    assert mock_log.call_args.kwargs['context_id'] == context_id
    assert mock_log.call_args.kwargs['context_data']['name'] == 'Test Context'


@pytest.mark.asyncio
@patch('app.services.context_service.context_service._log_context_access')
@patch('app.services.context_service.context_crud.get')
async def test_get_context_optimized_logs_failure(mock_crud_get, mock_log):
    """존재하지 않는 컨텍스트 조회 시 실패 로그를 남기고 예외를 발생시킨다."""
    mock_db = Mock()
    context_id = uuid4()
    mock_crud_get.return_value = None

    with pytest.raises(ContextNotFoundError):
        await context_service.get_context_optimized(
            db=mock_db,
            context_id=context_id,
            request=None,
            user_id=None,
        )

    mock_log.assert_called_once()
    assert mock_log.call_args.kwargs['action'] == 'read_failed'
    assert mock_log.call_args.kwargs['context_id'] == context_id


@pytest.mark.asyncio
@patch('app.services.context_service.context_service._log_context_access')
@patch('app.services.context_service.context_service._convert_db_to_pydantic')
@patch('app.services.context_service.context_crud.get')
async def test_get_context_optimized_records_response_time(mock_crud_get, mock_convert, mock_log):
    """응답 시간이 밀리초 단위로 감사 로그에 기록된다."""
    mock_db = Mock()
    context_id = uuid4()

    mock_db_context = Mock()
    mock_db_context.id = context_id
    mock_crud_get.return_value = mock_db_context

    mock_context = Mock()
    mock_context.name = 'Perf Context'
    mock_context.context_type = 'document'
    mock_convert.return_value = mock_context

    start = time.time()
    await context_service.get_context_optimized(
        db=mock_db,
        context_id=context_id,
        request=None,
        user_id=None,
    )
    elapsed = time.time() - start

    mock_log.assert_called_once()
    logged_ms = mock_log.call_args.kwargs['response_time_ms']
    assert isinstance(logged_ms, int)
    assert 0 <= logged_ms <= int(elapsed * 1000) + 10
