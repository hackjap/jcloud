"""Document conversion 관련 통합 테스트."""

from __future__ import annotations

from typing import Any
from unittest.mock import MagicMock, patch

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.core.config import settings
from app.services.workflow_processing_service import workflow_service


@pytest.fixture
def api_client():
    return TestClient(app)


@pytest.fixture(autouse=True)
def reset_workflow_service_state():
    """각 테스트마다 워크플로우 상태를 초기화한다."""
    workflow_service._processing_records.clear()
    workflow_service._request_cache.clear()
    workflow_service._duplicate_key_mapping.clear()
    yield
    workflow_service._processing_records.clear()
    workflow_service._request_cache.clear()
    workflow_service._duplicate_key_mapping.clear()


def test_convert_document_success(api_client: TestClient):
    """문서 변환 엔드포인트가 서비스 결과를 반환하는지 검증."""
    mock_response = {
        'markdown': '# Converted',
        'title': 'Converted',
        'metadata': {'author': 'tester'},
        'original_filename': 'sample.pdf',
        'file_size': 12,
        'processing_time': 0.1,
    }

    with patch('app.api.v1.document_conversion.router.DocumentConversionService') as mock_service_cls:
        mock_instance = MagicMock()
        mock_instance.convert_file.return_value = mock_response
        mock_service_cls.return_value = mock_instance

        files = {'file': ('sample.pdf', b'%PDF-1.4', 'application/pdf')}
        response = api_client.post('/api/v1/document-conversion/convert', files=files)

    assert response.status_code == 200
    body = response.json()
    assert body['title'] == 'Converted'
    assert body['markdown'] == '# Converted'


def test_get_supported_formats(api_client: TestClient):
    """지원 형식 정보를 반환한다."""
    formats = {
        'extensions': ['pdf'],
        'mime_types': ['application/pdf'],
        'max_file_size': 123,
        'max_file_size_mb': 1,
        'ai_features_available': False,
        'supported_ai_providers': [],
    }

    with patch('app.api.v1.document_conversion.router.DocumentConversionService') as mock_service_cls:
        mock_instance = MagicMock()
        mock_instance.get_supported_formats.return_value = formats
        mock_service_cls.return_value = mock_instance

        response = api_client.get('/api/v1/document-conversion/supported-formats')

    assert response.status_code == 200
    assert response.json() == formats


def test_document_conversion_health(api_client: TestClient):
    """헬스 체크 응답을 반환한다."""
    with patch('app.api.v1.document_conversion.router.DocumentConversionService') as mock_service_cls:
        mock_instance = MagicMock()
        mock_instance.health_check.return_value = {
            'status': 'healthy',
            'service': 'Document Conversion Service',
            'ai_features_available': False,
        }
        mock_service_cls.return_value = mock_instance

        response = api_client.get('/api/v1/document-conversion/health')

    assert response.status_code == 200
    assert response.json()['status'] == 'healthy'


def test_send_to_agent_triggers_webhook(api_client: TestClient, monkeypatch: pytest.MonkeyPatch):
    """n8n 전송 API가 Processing ID를 반환하고 웹훅을 한 번 호출하는지 확인."""
    monkeypatch.setattr(settings, 'N8N_WEBHOOK_URL', 'http://n8n.test/webhook', raising=False)

    class DummyResponse:
        status_code = 200
        headers: dict[str, Any] = {}
        text = 'ok'

    clients: list[Any] = []

    class DummyAsyncClient:
        def __init__(self, *args: Any, **kwargs: Any) -> None:
            self.post_calls: list[tuple[str, Any, Any]] = []
            clients.append(self)

        async def __aenter__(self) -> 'DummyAsyncClient':
            return self

        async def __aexit__(self, exc_type, exc, tb) -> None:
            return None

        async def post(self, url: str, json: Any, headers: Any) -> DummyResponse:
            self.post_calls.append((url, json, headers))
            return DummyResponse()

    with patch('app.api.v1.document_conversion.router.httpx.AsyncClient', DummyAsyncClient):
        payload = {
            'filename': 'note.md',
            'title': 'Note',
            'markdown': '# Hello',
            'processingTime': 1.23,
            'fileSize': 2048,
            'timestamp': '2024-01-01T00:00:00Z',
        }
        response = api_client.post('/api/v1/document-conversion/send-to-agent', json=payload)
        assert response.status_code == 200
        data = response.json()
        assert data['success'] is True
        assert data.get('is_duplicate', False) is False
        assert clients and len(clients[0].post_calls) == 1

        # 동일 페이로드로 중복 요청 -> 웹훅 재호출 없이 기존 ID 반환
        duplicate = api_client.post('/api/v1/document-conversion/send-to-agent', json=payload)
        assert duplicate.status_code == 200
        dup_body = duplicate.json()
        assert dup_body['is_duplicate'] is True
        assert len(clients) == 1  # 새 클라이언트 생성되지 않음
        assert len(clients[0].post_calls) == 1
