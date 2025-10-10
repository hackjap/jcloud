"""Embedding helper tests for MCP server."""

import asyncio
from unittest.mock import AsyncMock

import httpx
import pytest

import mcp_server_http
from mcp_server_http import _fetch_embedding_status, _trigger_embedding_job

from test.fixtures.helpers import make_response, run_async
from test.fixtures.data import RESPONSE_TEMPLATES


class TestEmbeddingOperations:
    def test_trigger_embedding_job_success(self):
        # 기대: 2xx 응답이면 예외 없이 None을 반환한다.
        client = AsyncMock(spec=httpx.AsyncClient)
        client.post.return_value = make_response(202, json_data={"status": "accepted"})
        headers = {"X-Workspace-ID": "ws-1"}

        result = run_async(_trigger_embedding_job(client, "ctx-1", headers))

        assert result is None
        client.post.assert_awaited_once_with(
            f"{mcp_server_http.FASTAPI_BASE_URL}/api/v1/contexts/ctx-1/embed",
            headers=headers,
        )

    def test_trigger_embedding_job_failure(self):
        # 기대: 5xx 응답 시 RuntimeError가 발생한다.
        client = AsyncMock(spec=httpx.AsyncClient)
        client.post.return_value = make_response(500, json_data={"detail": "boom"})

        with pytest.raises(RuntimeError) as excinfo:
            asyncio.run(_trigger_embedding_job(client, "ctx-1", {}))

        assert "Embedding trigger failed" in str(excinfo.value)

    def test_fetch_embedding_status_success(self):
        # 기대: 상태 API가 200이면 JSON 페이로드를 그대로 돌려준다.
        payload = RESPONSE_TEMPLATES["embedding_response"]("completed", 2)
        client = AsyncMock(spec=httpx.AsyncClient)
        client.get.return_value = make_response(200, json_data=payload)

        result = run_async(_fetch_embedding_status(client, "ctx-1", {}))

        assert result == payload
        client.get.assert_awaited_once_with(
            f"{mcp_server_http.FASTAPI_BASE_URL}/api/v1/contexts/ctx-1/embedding-status",
            headers={},
        )
