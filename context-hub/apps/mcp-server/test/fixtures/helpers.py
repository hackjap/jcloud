# Improved test helper functions and utilities.

import asyncio
from typing import Any, Dict, List, Optional, Union, Callable
from unittest.mock import AsyncMock
import httpx
import pytest


def make_response(
    status_code: int = 200,
    *,
    json_data: Optional[Dict[str, Any]] = None,
    method: str = "GET",
    url: str = "http://test",
    content: Optional[str] = None,
    headers: Optional[Dict[str, str]] = None,
) -> httpx.Response:
    """
    HTTP 응답 객체를 생성하는 팩토리 함수

    개선사항:
    - 타입 힌트 명확화
    - 헤더 지원 추가
    - 문서화 개선

    Args:
        status_code: HTTP 상태 코드
        json_data: JSON 응답 데이터
        method: HTTP 메서드
        url: 요청 URL
        content: 텍스트 응답 내용
        headers: 응답 헤더

    Returns:
        httpx.Response 객체
    """
    request = httpx.Request(method, url, headers=headers or {})

    if json_data is not None:
        return httpx.Response(
            status_code,
            json=json_data,
            request=request,
            headers=headers or {}
        )

    encoded = content.encode("utf-8") if content is not None else b""
    return httpx.Response(
        status_code,
        content=encoded,
        request=request,
        headers=headers or {}
    )


class AsyncClientMocker:
    """
    AsyncClient 모킹을 위한 전용 클래스

    개선사항:
    - 단일 책임 원칙 적용
    - 재사용성 향상
    - 에러 처리 개선
    - 메서드 확장성
    """

    def __init__(self, monkeypatch: pytest.MonkeyPatch):
        self.monkeypatch = monkeypatch
        self.created_clients: List[AsyncMock] = []

    def setup(
        self,
        *,
        get: Optional[Union[List[httpx.Response], Callable, httpx.Response]] = None,
        post: Optional[Union[List[httpx.Response], Callable, httpx.Response]] = None,
        put: Optional[Union[List[httpx.Response], Callable, httpx.Response]] = None,
        delete: Optional[Union[List[httpx.Response], Callable, httpx.Response]] = None,
        patch: Optional[Union[List[httpx.Response], Callable, httpx.Response]] = None,
    ) -> List[AsyncMock]:
        """
        AsyncClient의 HTTP 메서드들을 모킹

        Args:
            get: GET 요청에 대한 응답 또는 함수
            post: POST 요청에 대한 응답 또는 함수
            put: PUT 요청에 대한 응답 또는 함수
            delete: DELETE 요청에 대한 응답 또는 함수
            patch: PATCH 요청에 대한 응답 또는 함수

        Returns:
            생성된 AsyncMock 클라이언트들의 리스트
        """

        def factory(*args: Any, **kwargs: Any) -> AsyncMock:
            client = AsyncMock()
            client.__aenter__.return_value = client
            client.__aexit__.return_value = False

            # HTTP 메서드별 설정
            self._setup_method(client, "get", get)
            self._setup_method(client, "post", post)
            self._setup_method(client, "put", put)
            self._setup_method(client, "delete", delete)
            self._setup_method(client, "patch", patch)

            self.created_clients.append(client)
            return client

        # httpx 모듈의 AsyncClient을 모킹된 factory로 교체
        import mcp_server_http
        self.monkeypatch.setattr(mcp_server_http.httpx, "AsyncClient", factory)
        return self.created_clients

    def _setup_method(
        self,
        client: AsyncMock,
        method_name: str,
        side_effect: Optional[Union[List[httpx.Response], Callable, httpx.Response]]
    ) -> None:
        """
        개별 HTTP 메서드 설정

        Args:
            client: 모킹할 클라이언트
            method_name: HTTP 메서드 이름
            side_effect: 응답 데이터 또는 함수
        """
        if side_effect is None:
            setattr(client, method_name, AsyncMock())
        elif callable(side_effect):
            setattr(client, method_name, AsyncMock(side_effect=side_effect))
        elif isinstance(side_effect, list):
            setattr(client, method_name, AsyncMock(side_effect=side_effect))
        else:
            # 단일 응답인 경우 리스트로 래핑
            setattr(client, method_name, AsyncMock(side_effect=[side_effect]))

    def verify_call_count(self, method: str, expected_count: int) -> None:
        """
        특정 메서드의 호출 횟수 검증

        Args:
            method: 검증할 HTTP 메서드
            expected_count: 예상 호출 횟수
        """
        for client in self.created_clients:
            if hasattr(client, method):
                actual_count = getattr(client, method).await_count
                assert actual_count == expected_count, \
                    f"Expected {method} to be called {expected_count} times, but was called {actual_count} times"

    def get_last_call_args(self, method: str) -> tuple:
        """
        마지막 호출의 인수 반환

        Args:
            method: HTTP 메서드

        Returns:
            마지막 호출의 args, kwargs
        """
        for client in self.created_clients:
            if hasattr(client, method):
                mock_method = getattr(client, method)
                if mock_method.await_args_list:
                    return mock_method.await_args_list[-1]

        raise AssertionError(f"No calls found for method {method}")


def run_async(coro) -> Any:
    """
    비동기 코루틴 실행 헬퍼

    개선사항:
    - 함수명 명확화 (run -> run_async)
    - 타입 힌트 추가
    - 에러 처리 개선

    Args:
        coro: 실행할 코루틴

    Returns:
        코루틴 실행 결과

    Raises:
        AssertionError: 실행 실패 시 디버깅 정보와 함께
    """
    try:
        return asyncio.run(coro)
    except Exception as e:
        # 테스트 디버깅을 위한 에러 컨텍스트 추가
        raise AssertionError(f"Async execution failed: {e}") from e


def create_mock_project_lookup(return_value: Optional[str] = "proj-uuid"):
    """프로젝트 조회 함수 모킹 헬퍼"""
    async def mock_project_lookup(*args, **kwargs):
        return return_value
    return mock_project_lookup


def create_mock_sleep():
    """asyncio.sleep 모킹 헬퍼"""
    async def mock_sleep(*args, **kwargs):
        pass
    return mock_sleep


class MemoryMonitor:
    """메모리 사용량 모니터링 유틸리티"""

    def __init__(self):
        import psutil
        import os
        self.process = psutil.Process(os.getpid())
        self.initial_memory = self.process.memory_info().rss

    def get_memory_increase(self) -> int:
        """메모리 증가량 반환 (bytes)"""
        current_memory = self.process.memory_info().rss
        return current_memory - self.initial_memory

    def assert_memory_limit(self, limit_mb: int = 100):
        """메모리 사용량 제한 검증"""
        increase = self.get_memory_increase()
        limit_bytes = limit_mb * 1024 * 1024

        assert increase < limit_bytes, \
            f"Memory usage increased by {increase / (1024*1024):.2f}MB, limit is {limit_mb}MB"


def create_embedding_responses(
    status: str = "success",
    attempts: int = 1,
    context_id: str = "ctx-1"
) -> tuple:
    """임베딩 워크플로우용 응답 생성 헬퍼"""
    post_responses = [
        make_response(201, json_data={"id": context_id}),
        make_response(201, json_data={"message": "workspace"}),
        make_response(201, json_data={"message": "project"}),
        make_response(202, json_data={"context_id": context_id}),
    ]

    get_responses = [
        make_response(200, json_data={
            "context_id": context_id,
            "status": status,
            "attempts": attempts
        })
    ]

    return post_responses, get_responses