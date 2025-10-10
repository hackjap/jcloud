"""플랫폼 상태 API 통합 테스트."""

from __future__ import annotations

from unittest.mock import MagicMock, patch

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.core.database import get_db


@pytest.fixture
def api_client():
    return TestClient(app)


@pytest.fixture
def override_db():
    def fake_get_db():
        mock_session = MagicMock()
        mock_session.execute.return_value = None
        yield mock_session

    app.dependency_overrides[get_db] = fake_get_db
    try:
        yield
    finally:
        app.dependency_overrides.pop(get_db, None)


def test_status_endpoint_reports_services(api_client: TestClient, override_db):
    with patch('app.api.v1.status.router.DocumentConversionService') as mock_conv_cls:
        mock_instance = MagicMock()
        mock_instance.health_check.return_value = {
            'status': 'healthy',
            'message': 'ok',
        }
        mock_conv_cls.return_value = mock_instance

        response = api_client.get('/api/v1/status')

    assert response.status_code == 200
    body = response.json()
    assert body['overall'] in {'healthy', 'degraded'}
    service_names = [service['name'] for service in body['services']]
    assert 'Document Conversion (Python)' in service_names
    assert 'API (core)' in service_names
