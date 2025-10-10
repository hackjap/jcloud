# Pytest configuration and shared fixtures for MCP server tests.

import pytest
from unittest.mock import AsyncMock
from test.fixtures.data import (
    TEST_CONTEXTS, TEST_WORKSPACES, TEST_PROJECTS,
    RESPONSE_TEMPLATES, DEFAULT_HEADERS,
    VECTOR_SEARCH_RESULTS, AGGREGATED_SEARCH_RESPONSE
)
from test.fixtures.helpers import (
    AsyncClientMocker, make_response,
    create_mock_project_lookup, create_mock_sleep,
    create_embedding_responses, MemoryMonitor
)


@pytest.fixture
def async_client_mocker(monkeypatch):
    """AsyncClient 모킹을 위한 픽스처"""
    return AsyncClientMocker(monkeypatch)


@pytest.fixture
def sample_context():
    """샘플 컨텍스트 데이터"""
    return TEST_CONTEXTS[0]


@pytest.fixture
def sample_contexts():
    """여러 샘플 컨텍스트 데이터"""
    return TEST_CONTEXTS[:2]


@pytest.fixture
def sample_workspace():
    """샘플 워크스페이스 데이터"""
    return TEST_WORKSPACES[0]


@pytest.fixture
def sample_project():
    """샘플 프로젝트 데이터"""
    return TEST_PROJECTS[0]


@pytest.fixture
def default_headers():
    """기본 요청 헤더"""
    return DEFAULT_HEADERS.copy()


@pytest.fixture
def mock_successful_context_response(async_client_mocker):
    """성공적인 컨텍스트 응답 모킹"""
    def _setup(context_data=None):
        context_data = context_data or TEST_CONTEXTS[0].to_dict()
        responses = [make_response(200, json_data=context_data)]
        return async_client_mocker.setup(get=responses)
    return _setup


@pytest.fixture
def mock_error_responses(async_client_mocker):
    """에러 응답을 위한 모킹 설정"""
    def _setup(status_code=404, error_data=None):
        error_data = error_data or {"detail": "Not found"}
        responses = [make_response(status_code, json_data=error_data)]
        return async_client_mocker.setup(get=responses)
    return _setup


@pytest.fixture
def mock_search_responses(async_client_mocker):
    """검색 응답 모킹"""
    def _setup(results=None, aggregated=False):
        if aggregated:
            response_data = AGGREGATED_SEARCH_RESPONSE.copy()
            if results:
                response_data["results"] = results
        else:
            response_data = {
                "results": results or VECTOR_SEARCH_RESULTS,
                "total_count": len(results) if results else len(VECTOR_SEARCH_RESULTS)
            }

        responses = [make_response(200, json_data=response_data)]
        return async_client_mocker.setup(post=responses)
    return _setup


@pytest.fixture
def mock_embedding_workflow(async_client_mocker, monkeypatch):
    """임베딩 워크플로우 전체 모킹"""
    def _setup(
        embedding_status="success",
        attempts=1,
        context_id="ctx-1",
        should_retry=False
    ):
        post_responses, get_responses = create_embedding_responses(
            embedding_status, attempts, context_id
        )

        # 재시도 시나리오인 경우 실패 응답 추가
        if should_retry:
            failed_response = make_response(200, json_data={
                "context_id": context_id,
                "status": "failed",
                "error": "embedding failed",
                "attempts": 1
            })
            get_responses.insert(0, failed_response)
            post_responses.append(
                make_response(202, json_data={"context_id": context_id})
            )

        async_client_mocker.setup(post=post_responses, get=get_responses)

        # 프로젝트 조회 및 sleep 모킹
        monkeypatch.setattr(
            "mcp_server_http._get_project_uuid_by_name",
            create_mock_project_lookup("proj-uuid")
        )
        monkeypatch.setattr(
            "mcp_server_http.asyncio.sleep",
            create_mock_sleep()
        )

        return async_client_mocker.created_clients

    return _setup


@pytest.fixture
def memory_monitor():
    """메모리 사용량 모니터링"""
    monitor = MemoryMonitor()
    yield monitor
    # 테스트 완료 후 메모리 증가량이 100MB를 초과하면 경고
    monitor.assert_memory_limit(100)


@pytest.fixture
def mock_timeout_error(async_client_mocker):
    """타임아웃 에러 시뮬레이션"""
    def _setup():
        import httpx

        def raise_timeout(*args, **kwargs):
            raise httpx.TimeoutException("Request timeout")

        return async_client_mocker.setup(get=raise_timeout)
    return _setup


@pytest.fixture
def mock_connection_error(async_client_mocker):
    """연결 에러 시뮬레이션"""
    def _setup():
        import httpx

        def raise_connection_error(*args, **kwargs):
            raise httpx.ConnectError("Connection failed")

        return async_client_mocker.setup(get=raise_connection_error)
    return _setup


@pytest.fixture
def mock_http_error(async_client_mocker):
    """HTTP 에러 시뮬레이션"""
    def _setup(status_code=500, detail="Internal server error"):
        responses = [make_response(status_code, json_data={"detail": detail})]
        return async_client_mocker.setup(get=responses)
    return _setup


# 성능 테스트용 마커
def pytest_configure(config):
    """pytest 설정"""
    config.addinivalue_line(
        "markers", "slow: marks tests as slow (deselect with '-m \"not slow\"')"
    )
    config.addinivalue_line(
        "markers", "integration: marks tests as integration tests"
    )
    config.addinivalue_line(
        "markers", "benchmark: marks tests as benchmark tests"
    )


# 테스트 병렬 실행을 위한 설정
@pytest.fixture(scope="session")
def setup_test_environment():
    """테스트 환경 초기 설정"""
    # 테스트 로깅 설정
    import logging
    logging.getLogger("httpx").setLevel(logging.WARNING)
    logging.getLogger("asyncio").setLevel(logging.WARNING)

    # 테스트 데이터 검증
    assert len(TEST_CONTEXTS) > 0, "Test contexts should be available"
    assert len(TEST_WORKSPACES) > 0, "Test workspaces should be available"

    yield

    # 테스트 완료 후 정리
    pass