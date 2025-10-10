"""Vector search helper tests."""

import pytest

import mcp_server_http
from mcp_server_http import (
    _perform_llamaindex_search,
    _perform_llamaindex_search_aggregated,
)

from test.fixtures.helpers import make_response, run_async
from test.fixtures.data import VECTOR_SEARCH_RESULTS, AGGREGATED_SEARCH_RESPONSE


class TestSearchOperations:
    def test_perform_llamaindex_search_empty_query(self):
        # 기대: 빈 쿼리는 즉시 빈 리스트를 반환한다.
        result = run_async(_perform_llamaindex_search("", workspace="ws-1"))
        assert result == []

    def test_perform_llamaindex_search_success(self, async_client_mocker):
        # 기대: 200 응답이면 결과 목록을 그대로 돌려준다.
        payload = {"results": VECTOR_SEARCH_RESULTS}
        clients = async_client_mocker.setup(
            post=[make_response(200, json_data=payload)]
        )

        result = run_async(
            _perform_llamaindex_search(
                "API development",
                workspace="ws-1",
                project_id="proj-1",
                limit=10,
            )
        )

        assert result == VECTOR_SEARCH_RESULTS
        client = clients[0]
        client.post.assert_awaited_once_with(
            f"{mcp_server_http.FASTAPI_BASE_URL}/api/v1/search/vector",
            json={
                "query": "API development",
                "limit": 10,
                "workspace": "ws-1",
                "project": "proj-1",
                "per_item_format": True,
            },
            timeout=mcp_server_http.VECTOR_SEARCH_TIMEOUT,
        )

    def test_perform_llamaindex_search_non_200(self, async_client_mocker):
        # 기대: 비정상 상태 코드면 예외를 발생시킨다.
        async_client_mocker.setup(
            post=[make_response(500, json_data={"detail": "error"})]
        )

        with pytest.raises(Exception):
            run_async(_perform_llamaindex_search("test", workspace="ws-1"))

    def test_perform_llamaindex_search_invalid_json(self, async_client_mocker):
        # 기대: JSON 파싱 실패 시 예외가 발생한다.
        async_client_mocker.setup(
            post=[make_response(200, content="not json")]
        )

        with pytest.raises(Exception):
            run_async(_perform_llamaindex_search("test", workspace="ws-1"))

    def test_perform_llamaindex_search_aggregated_empty_query(self):
        # 기대: 집계 검색에서도 빈 쿼리는 빈 결과를 반환한다.
        result = run_async(
            _perform_llamaindex_search_aggregated("", workspace="ws-1")
        )

        assert result["success"] is True
        assert result["results"] == []

    def test_perform_llamaindex_search_aggregated_success(self, async_client_mocker):
        # 기대: 성공 응답이면 집계 결과 전체를 받은 그대로 전달한다.
        clients = async_client_mocker.setup(
            post=[make_response(200, json_data=AGGREGATED_SEARCH_RESPONSE)]
        )

        result = run_async(
            _perform_llamaindex_search_aggregated(
                "backend",
                workspace="ws-1",
                project_id="proj-1",
            )
        )

        assert result == AGGREGATED_SEARCH_RESPONSE
        client = clients[0]
        client.post.assert_awaited_once_with(
            f"{mcp_server_http.FASTAPI_BASE_URL}/api/v1/search/vector/aggregated",
            json={
                "query": "backend",
                "workspace": "ws-1",
                "limit": 20,
                "max_snippets_per_context": 2,
                "project": "proj-1",
            },
            timeout=mcp_server_http.VECTOR_SEARCH_TIMEOUT,
        )

    def test_perform_llamaindex_search_aggregated_failure(self, async_client_mocker):
        # 기대: 오류 응답이면 예외가 발생한다.
        async_client_mocker.setup(
            post=[make_response(500, json_data={"detail": "boom"})]
        )

        with pytest.raises(Exception):
            run_async(
                _perform_llamaindex_search_aggregated(
                    "query",
                    workspace="ws-1",
                )
            )
