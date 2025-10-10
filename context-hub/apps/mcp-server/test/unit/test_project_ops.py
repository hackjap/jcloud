"""Project helper tests aligned with current implementation."""

import asyncio
from unittest.mock import AsyncMock

import httpx
import pytest

import mcp_server_http
from mcp_server_http import (
    _create_project_mapping,
    _create_workspace_mapping,
    _get_project_uuid_by_name,
)

from test.fixtures.helpers import make_response, run_async
from test.fixtures.data import TEST_PROJECTS


class TestProjectOperations:
    """프로젝트 관련 연산 헬퍼 테스트"""

    def test_get_project_uuid_found(self, async_client_mocker):
        # 기대: 프로젝트가 존재하면 UUID를 반환하고 httpx 호출이 수행된다.
        project_name = TEST_PROJECTS[0].name
        workspace_id = TEST_PROJECTS[0].workspace_id
        project_payload = {"project_id": TEST_PROJECTS[0].id}

        clients = async_client_mocker.setup(
            get=[make_response(200, json_data=project_payload)]
        )

        result = run_async(_get_project_uuid_by_name(project_name, workspace_id))

        assert result == TEST_PROJECTS[0].id
        client = clients[0]
        client.get.assert_awaited_once_with(
            f"{mcp_server_http.FASTAPI_BASE_URL}/api/v1/workspaces/{workspace_id}/project_id/{project_name}",
            timeout=mcp_server_http.CRUD_TIMEOUT,
        )

    def test_get_project_uuid_missing(self, async_client_mocker):
        # 기대: 404 응답이면 None을 반환한다.
        project_name = "Nonexistent"
        workspace_id = TEST_PROJECTS[0].workspace_id

        async_client_mocker.setup(
            get=[make_response(404, json_data={"detail": "Not found"})]
        )

        result = run_async(_get_project_uuid_by_name(project_name, workspace_id))

        assert result is None

    def test_get_project_uuid_no_workspace(self):
        # 기대: workspace 인자가 없으면 즉시 None을 돌려준다.
        result = run_async(_get_project_uuid_by_name("Any", workspace=None))
        assert result is None


class TestMappingOperations:
    """워크스페이스/프로젝트 매핑 헬퍼 테스트"""

    def test_create_workspace_mapping_success(self):
        # 기대: 성공 상태 코드면 None을 반환하며 추가 경고가 없다.
        client = AsyncMock(spec=httpx.AsyncClient)
        client.post.return_value = make_response(201, json_data={"ok": True})

        result = run_async(
            _create_workspace_mapping(
                client,
                workspace_id="ws-test",
                context_id="ctx-1",
                headers={"Authorization": "Bearer token"},
            )
        )

        assert result is None
        client.post.assert_awaited_once_with(
            f"{mcp_server_http.FASTAPI_BASE_URL}/api/v1/workspaces/ws-test/contexts/ctx-1",
            headers={"Authorization": "Bearer token"},
        )

    def test_create_workspace_mapping_conflict(self):
        # 기대: 409 응답 시 충돌 경고 문자열을 반환한다.
        client = AsyncMock(spec=httpx.AsyncClient)
        client.post.return_value = make_response(409, json_data={"detail": "exists"})

        result = run_async(
            _create_workspace_mapping(
                client,
                workspace_id="ws-test",
                context_id="ctx-1",
                headers={},
            )
        )

        assert result == "Workspace mapping already exists (409)"

    def test_create_workspace_mapping_failure(self):
        # 기대: 비정상 응답이면 RuntimeError를 발생시킨다.
        client = AsyncMock(spec=httpx.AsyncClient)
        client.post.return_value = make_response(500, json_data={"detail": "boom"})

        with pytest.raises(RuntimeError) as excinfo:
            asyncio.run(
                _create_workspace_mapping(
                    client,
                    workspace_id="ws-test",
                    context_id="ctx-1",
                    headers={},
                )
            )

        assert "Workspace mapping failed" in str(excinfo.value)

    def test_create_project_mapping_success(self):
        # 기대: 성공 응답이면 None을 반환한다.
        client = AsyncMock(spec=httpx.AsyncClient)
        client.post.return_value = make_response(204, json_data={})

        result = run_async(
            _create_project_mapping(
                client,
                project_id="proj-1",
                context_id="ctx-1",
                headers={},
            )
        )

        assert result is None
        client.post.assert_awaited_once_with(
            f"{mcp_server_http.FASTAPI_BASE_URL}/api/v1/projects/proj-1/contexts/ctx-1",
            headers={},
        )

    def test_create_project_mapping_conflict(self):
        # 기대: 프로젝트 매핑이 이미 있으면 충돌 메시지를 돌려준다.
        client = AsyncMock(spec=httpx.AsyncClient)
        client.post.return_value = make_response(409, json_data={"detail": "exists"})

        result = run_async(
            _create_project_mapping(
                client,
                project_id="proj-1",
                context_id="ctx-1",
                headers={},
            )
        )

        assert result == "Project mapping already exists (409)"

    def test_create_project_mapping_failure(self):
        # 기대: 5xx 응답이면 RuntimeError가 발생한다.
        client = AsyncMock(spec=httpx.AsyncClient)
        client.post.return_value = make_response(500, json_data={"detail": "boom"})

        with pytest.raises(RuntimeError) as excinfo:
            asyncio.run(
                _create_project_mapping(
                    client,
                    project_id="proj-1",
                    context_id="ctx-1",
                    headers={},
                )
            )

        assert "Project mapping failed" in str(excinfo.value)
