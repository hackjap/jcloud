"""Integration-level tests for MCP tools."""

import mcp_server_http
from mcp_server_http import add_context, search_context

from test.fixtures.helpers import make_response, run_async
from test.fixtures.data import AGGREGATED_SEARCH_RESPONSE, DEFAULT_HEADERS, VECTOR_SEARCH_RESULTS


class TestSearchContextTool:
    def test_search_context_empty_query(self):
        # 기대: 빈 쿼리는 빈 결과와 success True를 반환한다.
        headers = DEFAULT_HEADERS.copy()
        result = run_async(search_context("", headers))
        assert result["success"] is True
        assert result["results"] == []

    def test_search_context_missing_workspace(self):
        # 기대: 워크스페이스 헤더 없으면 workspace_not_found 에러가 난다.
        result = run_async(search_context("query", request_headers={}))
        assert result["error"] == "workspace_not_found"

    def test_search_context_project_not_found(self, monkeypatch):
        # 기대: 프로젝트 조회 실패 시 project_not_found 에러가 반환된다.
        headers = DEFAULT_HEADERS.copy()
        headers["X-Project-Name"] = "missing"

        async def fake_lookup(project, workspace=None):
            return None

        monkeypatch.setattr(mcp_server_http, "_get_project_uuid_by_name", fake_lookup)

        result = run_async(search_context("query", headers, project="missing", format_mode="aggregate"))
        assert result["error"] == "project_not_found"

    def test_search_context_aggregated_success(self, monkeypatch):
        # 기대: 집계 모드가 성공하면 백엔드 응답을 그대로 전달한다.
        headers = DEFAULT_HEADERS.copy()

        async def fake_lookup(project, workspace=None):
            return "proj-1"

        async def fake_aggregated(**kwargs):
            return AGGREGATED_SEARCH_RESPONSE

        monkeypatch.setattr(mcp_server_http, "_get_project_uuid_by_name", fake_lookup)
        monkeypatch.setattr(mcp_server_http, "_perform_llamaindex_search_aggregated", fake_aggregated)

        result = run_async(
            search_context(
                "API",
                headers,
                project="Test Project",
                format_mode="aggregate",
            )
        )

        assert result["success"] is True
        assert result["results"] == AGGREGATED_SEARCH_RESPONSE["results"]

    def test_search_context_item_success(self, monkeypatch):
        # 기대: item 모드에서는 벡터 검색 결과 목록을 돌려준다.
        headers = DEFAULT_HEADERS.copy()

        async def fake_search(**kwargs):
            return VECTOR_SEARCH_RESULTS

        monkeypatch.setattr(mcp_server_http, "_perform_llamaindex_search", fake_search)

        result = run_async(search_context("backend", headers, format_mode="item"))
        assert result["success"] is True
        assert result["results"] == VECTOR_SEARCH_RESULTS

    def test_search_context_unexpected_error(self, monkeypatch):
        # 기대: 내부 예외가 발생하면 api_error 응답을 만든다.
        headers = DEFAULT_HEADERS.copy()

        async def raise_error(**kwargs):
            raise RuntimeError("Unexpected error")

        monkeypatch.setattr(mcp_server_http, "_perform_llamaindex_search", raise_error)

        result = run_async(search_context("backend", headers, format_mode="item"))
        assert result["error"] == "api_error"
        assert "Unexpected error" in result["message"]


class TestAddContextTool:
    def test_add_context_success(self, async_client_mocker, monkeypatch):
        # 기대: 컨텍스트 생성과 임베딩 완료가 정상 처리된다.
        headers = DEFAULT_HEADERS.copy()
        created_context = {"id": "ctx-1", "name": "New Test Context"}
        embedding_status = {"context_id": "ctx-1", "status": "completed", "attempts": 1}

        async def fake_lookup(project, workspace=None):
            return "proj-1"

        async def fake_workspace_mapping(client, workspace_id, context_id, headers):
            return None

        async def fake_project_mapping(client, project_id, context_id, headers):
            return None

        async def fake_trigger(client, context_id, headers):
            return None

        async def fake_fetch(client, context_id, headers):
            return embedding_status

        async def fast_sleep(*args, **kwargs):
            return None

        monkeypatch.setattr(mcp_server_http, "_get_project_uuid_by_name", fake_lookup)
        monkeypatch.setattr(mcp_server_http, "_create_workspace_mapping", fake_workspace_mapping)
        monkeypatch.setattr(mcp_server_http, "_create_project_mapping", fake_project_mapping)
        monkeypatch.setattr(mcp_server_http, "_trigger_embedding_job", fake_trigger)
        monkeypatch.setattr(mcp_server_http, "_fetch_embedding_status", fake_fetch)
        monkeypatch.setattr(mcp_server_http.asyncio, "sleep", fast_sleep)

        async_client_mocker.setup(
            post=[
                make_response(201, json_data=created_context),
            ],
        )

        result = run_async(
            add_context(
                name="New Test Context",
                context_type="document",
                content="This is a new test context content",
                description="Test context description",
                project="Test Project",
                request_headers=headers,
            )
        )

        assert result["success"] is True
        assert result["context"] == created_context
        assert result["embedding_status"] == "completed"
        assert result["embedding_attempts"] == 1

    def test_add_context_embedding_retry_success(self, async_client_mocker, monkeypatch):
        # 기대: 임베딩이 재시도 끝에 성공하면 success 상태를 기록한다.
        headers = DEFAULT_HEADERS.copy()
        created_context = {"id": "ctx-1"}

        async def fake_lookup(project, workspace=None):
            return "proj-1"

        async def noop(*args, **kwargs):
            return None

        status_responses = [
            {"context_id": "ctx-1", "status": "pending", "attempts": 1},
            {"context_id": "ctx-1", "status": "success", "attempts": 2},
        ]

        async def fake_fetch(client, context_id, headers):
            return status_responses.pop(0)

        async def fast_sleep(*args, **kwargs):
            return None

        monkeypatch.setattr(mcp_server_http, "_get_project_uuid_by_name", fake_lookup)
        monkeypatch.setattr(mcp_server_http, "_create_workspace_mapping", noop)
        monkeypatch.setattr(mcp_server_http, "_create_project_mapping", noop)
        monkeypatch.setattr(mcp_server_http, "_trigger_embedding_job", noop)
        monkeypatch.setattr(mcp_server_http, "_fetch_embedding_status", fake_fetch)
        monkeypatch.setattr(mcp_server_http.asyncio, "sleep", fast_sleep)

        async_client_mocker.setup(post=[make_response(201, json_data=created_context)])

        result = run_async(
            add_context(
                name="Doc",
                context_type="document",
                content="body",
                project="Test",
                request_headers=headers,
            )
        )

        assert result["embedding_status"] == "success"
        assert result["embedding_attempts"] == 2

    def test_add_context_missing_workspace(self):
        # 기대: 헤더가 없으면 workspace_not_found 에러가 발생한다.
        result = run_async(
            add_context(
                name="Doc",
                context_type="document",
                content="body",
                request_headers={},
            )
        )

        assert result["error"] == "workspace_not_found"

    def test_add_context_project_lookup_missing(self, async_client_mocker, monkeypatch):
        # 기대: 프로젝트 조회 실패 시 project_not_found 에러를 반환한다.
        headers = DEFAULT_HEADERS.copy()

        async def fake_lookup(project, workspace=None):
            return None

        monkeypatch.setattr(mcp_server_http, "_get_project_uuid_by_name", fake_lookup)

        async_client_mocker.setup(post=[make_response(201, json_data={"id": "ctx-1"})])

        result = run_async(
            add_context(
                name="Doc",
                context_type="document",
                content="body",
                project="Missing",
                request_headers=headers,
            )
        )

        assert result["error"] == "project_not_found"

    def test_add_context_embedding_failure_after_retries(self, async_client_mocker, monkeypatch):
        # 기대: 임베딩이 끝내 완료되지 않으면 경고와 pending 상태를 남긴다.
        headers = DEFAULT_HEADERS.copy()
        created_context = {"id": "ctx-1"}

        async def fake_lookup(project, workspace=None):
            return "proj-1"

        async def fake_workspace_mapping(client, workspace_id, context_id, headers):
            return None

        async def fake_project_mapping(client, project_id, context_id, headers):
            return None

        async def fake_trigger(client, context_id, headers):
            return None

        # Always return pending status to force retry exhaustion
        async def fake_fetch(client, context_id, headers):
            return {"context_id": context_id, "status": "pending", "attempts": 10}

        async def fast_sleep(*args, **kwargs):
            return None

        monkeypatch.setattr(mcp_server_http, "_get_project_uuid_by_name", fake_lookup)
        monkeypatch.setattr(mcp_server_http, "_create_workspace_mapping", fake_workspace_mapping)
        monkeypatch.setattr(mcp_server_http, "_create_project_mapping", fake_project_mapping)
        monkeypatch.setattr(mcp_server_http, "_trigger_embedding_job", fake_trigger)
        monkeypatch.setattr(mcp_server_http, "_fetch_embedding_status", fake_fetch)
        monkeypatch.setattr(mcp_server_http.asyncio, "sleep", fast_sleep)

        async_client_mocker.setup(post=[make_response(201, json_data=created_context)])

        result = run_async(
            add_context(
                name="Doc",
                context_type="document",
                content="body",
                project="Test",
                request_headers=headers,
            )
        )

        assert result["success"] is True
        assert result["embedding_status"] == "pending"
        assert any("임베딩" in warning for warning in result.get("warnings", []))
