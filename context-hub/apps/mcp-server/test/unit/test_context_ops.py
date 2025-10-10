# Unit tests for context operations

import httpx

import mcp_server_http
from mcp_server_http import get_context, now_workspace

from test.fixtures.helpers import run_async, make_response
from test.fixtures.data import TEST_CONTEXTS, DEFAULT_HEADERS, ERROR_SCENARIOS


class TestContextOperations:
    """컨텍스트 관련 연산의 단위 테스트"""

    def test_get_context_success(self, async_client_mocker):
        """
        컨텍스트 조회 성공 시나리오 검증

        Given: 올바른 context_id와 workspace 헤더
        When: get_context 호출
        Then: 컨텍스트 데이터 반환됨
        """
        # 기대: 정상 호출 시 success True와 단일 컨텍스트 데이터가 반환된다.
        # Given
        context_id = "ctx-1"
        headers = DEFAULT_HEADERS.copy()

        expected_context = TEST_CONTEXTS[0].to_dict()
        clients = async_client_mocker.setup(get=[make_response(200, json_data=expected_context)])

        # When
        result = run_async(get_context(context_id, headers))

        # Then
        assert result["success"] is True
        assert result["total_count"] == 1
        assert result["contexts"][0]["id"] == expected_context["id"]
        client = clients[0]
        client.get.assert_awaited_once_with(
            f"{mcp_server_http.FASTAPI_BASE_URL}/api/v1/contexts/{context_id}",
            params={"workspace": headers["X-Workspace-ID"]},
            headers={"X-Workspace-ID": headers["X-Workspace-ID"]},
            timeout=2.0,
        )

    def test_get_context_not_found(self, async_client_mocker):
        """
        컨텍스트 조회 시 404 에러 검증

        Given: 존재하지 않는 context_id
        When: get_context 호출
        Then: not_found 에러 반환됨
        """
        # 기대: 404 응답이면 빈 결과와 total_count 0을 전달한다.
        # Given
        context_id = "ctx-missing"
        headers = DEFAULT_HEADERS.copy()

        error_scenario = ERROR_SCENARIOS["http_404"]
        clients = async_client_mocker.setup(get=[make_response(
            error_scenario["status_code"],
            json_data=error_scenario["response_data"]
        )])

        # When
        result = run_async(get_context(context_id, headers))

        # Then
        assert result["success"] is True
        assert result["total_count"] == 0
        assert result["contexts"] == []
        client = clients[0]
        client.get.assert_awaited_once()

    def test_get_context_missing_id(self):
        """
        컨텍스트 ID 누락 시 validation_error 검증

        Given: 빈 context_id
        When: get_context 호출
        Then: validation_error 반환됨
        """
        # 기대: context_id 미지정 시 실패 응답과 에러 메시지가 포함된다.
        # Given
        context_id = ""
        headers = DEFAULT_HEADERS.copy()
        # When
        result = run_async(get_context(context_id, headers))

        assert result["success"] is False
        assert result["error"] == "context_id는 필수 입력값입니다 (get-context)"

    def test_get_context_timeout(self, async_client_mocker):
        """
        컨텍스트 조회 시 타임아웃 에러 검증

        Given: 타임아웃이 발생하는 상황
        When: get_context 호출
        Then: timeout 에러 반환됨
        """
        # 기대: 타임아웃 발생 시 timeout 코드와 안내 메시지를 반환한다.
        # Given
        context_id = "ctx-1"
        headers = DEFAULT_HEADERS.copy()

        def raise_timeout(*args, **kwargs):
            raise httpx.TimeoutException("Request timeout")

        async_client_mocker.setup(get=raise_timeout)

        # When
        result = run_async(get_context(context_id, headers))

        # Then
        assert result["error"] == "timeout"
        assert "timeout" in result["message"].lower()

    def test_get_context_connection_error(self, async_client_mocker):
        """
        컨텍스트 조회 시 연결 에러 검증

        Given: 연결 에러가 발생하는 상황
        When: get_context 호출
        Then: connection_error 반환됨
        """
        # 기대: 연결 실패 시 connection_error 코드와 서버 접속 불가 메시지를 돌려준다.
        # Given
        context_id = "ctx-1"
        headers = DEFAULT_HEADERS.copy()

        def raise_connect_error(*args, **kwargs):
            raise httpx.ConnectError("Connection failed")

        async_client_mocker.setup(get=raise_connect_error)

        # When
        result = run_async(get_context(context_id, headers))

        # Then
        assert result["error"] == "connection_error"
        assert "cannot connect" in result["message"].lower()


class TestWorkspaceOperations:
    """워크스페이스 관련 연산의 단위 테스트"""

    def test_now_workspace_success(self, async_client_mocker):
        """
        워크스페이스 조회 성공 시나리오 검증

        Given: 올바른 x-workspace-id 헤더
        When: now_workspace 호출
        Then: 워크스페이스 데이터 반환됨
        """
        # 기대: 정상 호출 시 success True와 워크스페이스 데이터가 반환된다.
        # Given
        workspace_id = "7661a9da-3df7-4474-ae81-fe724ecbc470"
        headers = {"x-workspace-id": workspace_id}

        expected_workspace = {
            "id": workspace_id,
            "name": "Test Workspace",
            "created_at": "2024-01-01T00:00:00Z",
            "updated_at": "2024-01-01T00:00:00Z"
        }
        clients = async_client_mocker.setup(get=[make_response(200, json_data=expected_workspace)])

        # When
        result = run_async(now_workspace(headers))

        # Then
        assert result["success"] is True
        assert result["workspace"]["id"] == workspace_id
        assert result["workspace"]["name"] == expected_workspace["name"]
        client = clients[0]
        client.get.assert_awaited_once_with(
            f"{mcp_server_http.FASTAPI_BASE_URL}/api/v1/workspaces/{workspace_id}",
            headers={"accept": "application/json"},
            timeout=mcp_server_http.SEARCH_TIMEOUT,
        )

    def test_now_workspace_missing_header(self):
        """
        x-workspace-id 헤더 누락 시 validation_error 검증

        Given: x-workspace-id 헤더 누락
        When: now_workspace 호출
        Then: validation_error 반환됨
        """
        # 기대: x-workspace-id 미지정 시 실패 응답과 에러 메시지가 포함된다.
        # Given
        headers = {}

        # When
        result = run_async(now_workspace(headers))

        # Then
        assert result["success"] is False
        assert result["error"] == "validation_error"
        assert "x-workspace-id 헤더는 필수 입력값입니다" in result["message"]

    def test_now_workspace_not_found(self, async_client_mocker):
        """
        워크스페이스 조회 시 404 에러 검증

        Given: 존재하지 않는 workspace_id
        When: now_workspace 호출
        Then: not_found 에러 반환됨
        """
        # 기대: 404 응답이면 not_found 에러가 반환된다.
        # Given
        workspace_id = "00000000-0000-0000-0000-000000000000"
        headers = {"x-workspace-id": workspace_id}

        error_scenario = ERROR_SCENARIOS["http_404"]
        clients = async_client_mocker.setup(get=[make_response(
            error_scenario["status_code"],
            json_data=error_scenario["response_data"]
        )])

        # When
        result = run_async(now_workspace(headers))

        # Then
        assert result["success"] is False
        assert result["error"] == "not_found"
        client = clients[0]
        client.get.assert_awaited_once()

    def test_now_workspace_timeout(self, async_client_mocker):
        """
        워크스페이스 조회 시 타임아웃 에러 검증

        Given: 타임아웃이 발생하는 상황
        When: now_workspace 호출
        Then: timeout 에러 반환됨
        """
        # 기대: 타임아웃 발생 시 timeout 코드와 안내 메시지를 반환한다.
        # Given
        workspace_id = "7661a9da-3df7-4474-ae81-fe724ecbc470"
        headers = {"x-workspace-id": workspace_id}

        def raise_timeout(*args, **kwargs):
            raise httpx.TimeoutException("Request timeout")

        async_client_mocker.setup(get=raise_timeout)

        # When
        result = run_async(now_workspace(headers))

        # Then
        assert result["error"] == "timeout"
        assert "timeout" in result["message"].lower()
