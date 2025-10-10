"""DocumentConversionService 단위 테스트."""

from __future__ import annotations

from unittest.mock import MagicMock, patch

import pytest

from app.services.document_conversion_service import DocumentConversionService


@patch('app.services.document_conversion_service.MarkItDown')
def test_convert_file_uses_markitdown(mock_markitdown):
    """일반 문서 변환이 MarkItDown 결과를 그대로 반영하는지 확인."""
    mock_result = MagicMock()
    mock_result.text_content = '# Title\n\nBody'
    mock_result.metadata = {'author': 'tester'}
    mock_markitdown.return_value.convert.return_value = mock_result

    service = DocumentConversionService()
    output = service.convert_file(
        file_content=b'sample',
        filename='example.txt',
        file_type='text/plain',
        convert_images=False,
        extract_metadata=True,
        sanitize=False,
    )

    mock_markitdown.return_value.convert.assert_called_once()
    assert output['markdown'] == '# Title\n\nBody'
    assert output['title'] == 'Title'
    assert output['metadata'] == {'author': 'tester'}
    assert output['original_filename'] == 'example.txt'
    assert output['file_size'] == len(b'sample')
    assert output['processing_time'] >= 0


@patch('app.services.document_conversion_service.sanitize_markdown')
@patch('app.services.document_conversion_service.MarkItDown')
def test_convert_file_sanitize_option(mock_markitdown, mock_sanitize):
    """sanitize 옵션이 활성화되면 전처리 결과가 사용되는지 확인."""
    mock_result = MagicMock()
    mock_result.text_content = 'Raw Markdown'
    mock_result.metadata = None
    mock_markitdown.return_value.convert.return_value = mock_result
    mock_sanitize.return_value = 'Clean Markdown'

    service = DocumentConversionService()
    output = service.convert_file(
        file_content=b'sample',
        filename='example.md',
        file_type='text/markdown',
        convert_images=False,
        extract_metadata=False,
        sanitize=True,
    )

    mock_sanitize.assert_called_once_with('Raw Markdown')
    assert output['markdown'] == 'Clean Markdown'
    assert output['metadata'] == {}


@patch('app.services.document_conversion_service.MarkItDown')
def test_convert_file_missing_dependency_error(mock_markitdown):
    """필수 의존성 누락 시 사용자 친화적인 오류 메시지가 반환된다."""
    mock_markitdown.return_value.convert.side_effect = Exception(
        'MissingDependencyException: xlsx support missing'
    )

    service = DocumentConversionService()

    with pytest.raises(Exception) as exc:
        service.convert_file(
            file_content=b'sample',
            filename='report.xlsx',
            file_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        )

    assert 'XLSX 파일 변환을 위한 의존성이 누락되었습니다' in str(exc.value)


@patch('app.services.document_conversion_service.MarkItDown')
def test_health_check_success(mock_markitdown):
    """Health Check가 MarkItDown 변환을 호출해 정상 상태를 보고하는지 검증."""
    dummy_result = MagicMock()
    dummy_result.text_content = 'ok'
    mock_markitdown.return_value.convert.return_value = dummy_result

    service = DocumentConversionService()
    status = service.health_check()

    mock_markitdown.return_value.convert.assert_called()
    assert status['status'] == 'healthy'
    assert status['markitdown_available'] is True


@patch('app.services.document_conversion_service.MarkItDown')
def test_health_check_failure_returns_error(mock_markitdown):
    """Health Check 실패 시 비정상 응답을 반환한다."""
    mock_markitdown.return_value.convert.side_effect = RuntimeError('boom')

    service = DocumentConversionService()
    status = service.health_check()

    assert status['status'] == 'unhealthy'
    assert status['markitdown_available'] is False
    assert 'boom' in status['error']
