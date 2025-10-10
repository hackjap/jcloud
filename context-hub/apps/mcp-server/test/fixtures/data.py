# Tests data constants and utilities for MCP server tests.

from dataclasses import dataclass
from typing import Dict, Any, List
import httpx

@dataclass
class MockContext:
    """테스트용 컨텍스트 데이터"""
    id: str
    name: str
    description: str
    context_type: str = "document"
    version: str = "1.0.0"
    is_active: bool = True

    def to_dict(self) -> Dict[str, Any]:
        """딕셔너리로 변환"""
        return {
            "id": self.id,
            "name": self.name,
            "description": self.description,
            "context_type": self.context_type,
            "version": self.version,
            "is_active": self.is_active,
        }

@dataclass
class MockWorkspace:
    """테스트용 워크스페이스 데이터"""
    id: str
    name: str

    def to_dict(self) -> Dict[str, Any]:
        return {"id": self.id, "name": self.name}

@dataclass
class MockProject:
    """테스트용 프로젝트 데이터"""
    id: str
    name: str
    workspace_id: str

    def to_dict(self) -> Dict[str, Any]:
        return {
            "project_id": self.id,
            "name": self.name,
            "workspace_id": self.workspace_id,
        }

# 테스트 데이터 상수
TEST_CONTEXTS = [
    MockContext("ctx-1", "Test Context 1", "First test context"),
    MockContext("ctx-2", "Test Context 2", "Second test context"),
    MockContext("ctx-missing", "Missing Context", "Non-existent context"),
    MockContext("ctx-e2e-alpha", "E2E Search Alpha Context", "Alpha context for e2e verification"),
    MockContext("ctx-e2e-beta", "Beta Context For E2E Search", "Beta context for keyboard controls"),
]

TEST_WORKSPACES = [
    MockWorkspace("ws-1", "Test Workspace 1"),
    MockWorkspace("ws-2", "Test Workspace 2"),
    MockWorkspace("test-workspace", "Test Workspace"),
]

TEST_PROJECTS = [
    MockProject("proj-1", "Test Project 1", "ws-1"),
    MockProject("proj-uuid", "Test Project UUID", "ws-1"),
    MockProject("proj-name", "Test Project Name", "ws-1"),
]

# 공통 응답 템플릿
RESPONSE_TEMPLATES = {
    "success": lambda data: {"success": True, "data": data},
    "error": lambda msg, code="api_error": {"success": False, "error": code, "message": msg},
    "context_response": lambda ctx: ctx.to_dict() if hasattr(ctx, 'to_dict') else ctx,
    "context_list_response": lambda contexts, total=None: {
        "contexts": [ctx.to_dict() if hasattr(ctx, 'to_dict') else ctx for ctx in contexts],
        "total_count": total or len(contexts),
    },
    "search_response": lambda results, total=None: {
        "success": True,
        "results": results,
        "total_count": total or len(results),
        "response_time_ms": 42,
    },
    "embedding_response": lambda status, attempts=1: {
        "context_id": "ctx-1",
        "status": status,
        "attempts": attempts,
    },
}

# 공통 헤더
DEFAULT_HEADERS = {
    "X-Workspace-ID": "ws-1",
    "Content-Type": "application/json",
}

# 에러 시나리오 데이터
ERROR_SCENARIOS = {
    "timeout": {
        "exception": "httpx.TimeoutException",
        "message": "Request timeout",
        "expected_error": "timeout",
    },
    "connection_error": {
        "exception": "httpx.ConnectError",
        "message": "Connection failed",
        "expected_error": "connection_error",
    },
    "http_404": {
        "status_code": 404,
        "response_data": {"detail": "Not found"},
        "expected_error": "not_found",
    },
    "http_500": {
        "status_code": 500,
        "response_data": {"detail": "Internal server error"},
        "expected_error": "api_error",
    },
}

# 벡터 검색 테스트 데이터
VECTOR_SEARCH_RESULTS = [
    {
        "context_uuid": "ctx-1",
        "context_name": "Test Document 1",
        "snippet": "This is a test document about API development",
        "similarity_score": 0.95,
    },
    {
        "context_uuid": "ctx-2",
        "context_name": "Test Document 2",
        "snippet": "Another test document about backend services",
        "similarity_score": 0.87,
    },
]

AGGREGATED_SEARCH_RESPONSE = {
    "aggregated_content": "요약된 검색 결과입니다.",
    "results": VECTOR_SEARCH_RESULTS,
    "total_count": len(VECTOR_SEARCH_RESULTS),
    "response_time_ms": 150,
}