"""MCP message handling and protocol tests."""

import json

import httpx

import mcp_server_http
from mcp_server_http import MCPMessage, app, handle_mcp_message, list_tools, root

from test.fixtures.helpers import run_async


class TestMCPMessageHandling:
    def test_handle_mcp_initialize(self):
        # 기대: initialize 호출 시 프로토콜 버전 정보를 포함한 응답을 반환한다.
        message = MCPMessage(
            jsonrpc="2.0",
            id="1",
            method="initialize",
            params={"protocolVersion": "2024-11-05", "capabilities": {}},
        )

        result = run_async(handle_mcp_message(message))

        assert result["jsonrpc"] == "2.0"
        assert result["id"] == "1"
        assert result["result"]["protocolVersion"] == "2024-11-05"

    def test_handle_mcp_notifications_initialized(self):
        # 기대: notifications/initialized 는 빈 결과를 돌려준다.
        message = MCPMessage(jsonrpc="2.0", method="notifications/initialized", params={})

        result = run_async(handle_mcp_message(message))

        assert result == {"jsonrpc": "2.0", "id": None, "result": {}}

    def test_handle_mcp_tools_list(self):
        # 기대: tools/list 는 등록된 MCP 도구 목록을 제공한다.
        message = MCPMessage(jsonrpc="2.0", id="2", method="tools/list", params={})

        result = run_async(handle_mcp_message(message))

        assert result["jsonrpc"] == "2.0"
        assert result["id"] == "2"
        assert len(result["result"]["tools"]) >= 3

    def test_handle_mcp_tools_call_get(self, monkeypatch):
        # 기대: get-context 호출 시 JSON 문자열에 컨텍스트 데이터가 포함된다.
        message = MCPMessage(
            jsonrpc="2.0",
            id="3",
            method="tools/call",
            params={"name": "get-context", "arguments": {"context_id": "ctx-1"}},
        )

        fake_response = {"success": True, "contexts": ["ctx-1"]}

        async def fake_get_context(**kwargs):
            return fake_response

        monkeypatch.setattr(mcp_server_http, "get_context", fake_get_context)

        result = run_async(handle_mcp_message(message))

        assert result["result"]["content"][0]["type"] == "text"
        assert json.loads(result["result"]["content"][0]["text"]) == fake_response

    def test_handle_mcp_tools_call_search(self, monkeypatch):
        # 기대: search-context 호출 시 검색 결과를 직렬화해 반환한다.
        message = MCPMessage(
            jsonrpc="2.0",
            id="4",
            method="tools/call",
            params={"name": "search-context", "arguments": {"query": "API"}},
        )

        fake_response = {"success": True, "results": []}

        async def fake_search_context(**kwargs):
            return fake_response

        monkeypatch.setattr(mcp_server_http, "search_context", fake_search_context)

        result = run_async(handle_mcp_message(message))

        assert json.loads(result["result"]["content"][0]["text"]) == fake_response

    def test_handle_mcp_tools_call_add(self, monkeypatch):
        # 기대: add-context 호출 시 생성된 컨텍스트 정보를 돌려준다.
        message = MCPMessage(
            jsonrpc="2.0",
            id="5",
            method="tools/call",
            params={
                "name": "add-context",
                "arguments": {
                    "name": "New Context",
                    "content": "New content",
                    "context_type": "document",
                },
            },
        )

        fake_response = {"success": True, "context": {"id": "ctx-1"}}

        async def fake_add_context(**kwargs):
            return fake_response

        monkeypatch.setattr(mcp_server_http, "add_context", fake_add_context)

        result = run_async(handle_mcp_message(message))

        assert json.loads(result["result"]["content"][0]["text"]) == fake_response

    def test_handle_mcp_tools_call_now_workspace(self, monkeypatch):
        # 기대: now-workspace 호출 시 워크스페이스 정보를 돌려준다.
        message = MCPMessage(
            jsonrpc="2.0",
            id="6",
            method="tools/call",
            params={
                "name": "now-workspace",
                "arguments": {},
            },
        )

        fake_response = {
            "success": True,
            "workspace": {
                "id": "7661a9da-3df7-4474-ae81-fe724ecbc470",
                "name": "Test Workspace",
                "created_at": "2024-01-01T00:00:00Z",
                "updated_at": "2024-01-01T00:00:00Z"
            },
            "response_time_ms": 123
        }

        async def fake_now_workspace(**kwargs):
            return fake_response

        monkeypatch.setattr(mcp_server_http, "now_workspace", fake_now_workspace)

        result = run_async(handle_mcp_message(message))

        assert json.loads(result["result"]["content"][0]["text"]) == fake_response

    def test_handle_mcp_tools_call_unknown(self):
        # 기대: 알 수 없는 도구는 -32601 에러를 반환한다.
        message = MCPMessage(
            jsonrpc="2.0",
            id="7",
            method="tools/call",
            params={"name": "unsupported", "arguments": {}},
        )

        result = run_async(handle_mcp_message(message))

        assert result["error"]["code"] == -32601

    def test_handle_mcp_unknown_method(self):
        # 기대: 정의되지 않은 메서드는 -32601 에러를 반환한다.
        message = MCPMessage(jsonrpc="2.0", id="7", method="unknown", params={})

        result = run_async(handle_mcp_message(message))

        assert result["error"]["code"] == -32601

    def test_handle_mcp_exception(self, monkeypatch):
        # 기대: 처리 중 예외가 발생하면 -32603 에러와 메시지를 반환한다.
        message = MCPMessage(
            jsonrpc="2.0",
            id="8",
            method="tools/call",
            params={"name": "get-context", "arguments": {"context_id": "ctx-1"}},
        )

        async def raise_error(**kwargs):
            raise RuntimeError("boom")

        monkeypatch.setattr(mcp_server_http, "get_context", raise_error)

        result = run_async(handle_mcp_message(message))

        assert result["error"]["code"] == -32603
        assert result["error"]["message"] == "boom"

    def test_list_tools_route(self):
        # 기대: list_tools()는 등록된 MCP 도구 정보를 포함한다.
        result = run_async(list_tools())
        assert any(tool["name"] == "search-context" for tool in result["tools"])

    def test_root_route(self):
        # 기대: root()는 서버 소개 메시지를 반환한다.
        result = run_async(root())
        assert result["message"] == "Context Hub MCP Server"

    def test_fastapi_health_endpoint(self):
        # 기대: /health 는 healthy 상태를 리턴한다.
        async def call():
            transport = httpx.ASGITransport(app=app)
            async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
                response = await client.get("/health")
                return response.json()

        payload = run_async(call())
        assert payload["status"] == "healthy"

    def test_fastapi_mcp_info_endpoint(self):
        # 기대: /mcp 는 서버 메타데이터를 리턴한다.
        async def call():
            transport = httpx.ASGITransport(app=app)
            async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
                response = await client.get("/mcp")
                return response.json()

        payload = run_async(call())
        assert payload["name"] == "context-hub"

    def test_fastapi_mcp_endpoint(self, monkeypatch):
        # 기대: /mcp POST 는 handle_mcp_message 결과를 그대로 반환한다.
        async def fake_handle(message, request_headers=None):
            return {"jsonrpc": "2.0", "id": message.id, "result": {"ok": True}}

        monkeypatch.setattr(mcp_server_http, "handle_mcp_message", fake_handle)

        async def call():
            transport = httpx.ASGITransport(app=app)
            async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
                response = await client.post(
                    "/mcp",
                    json={"jsonrpc": "2.0", "id": "1", "method": "initialize"},
                )
                return response.json()

        payload = run_async(call())
        assert payload["result"]["ok"] is True

    def test_fastapi_tool_routes(self, monkeypatch):
        # 기대: 레거시 도구 엔드포인트는 success True 응답을 돌려준다.
        async def fake_get_context(**kwargs):
            return {"success": True, "contexts": []}

        async def fake_search_context(**kwargs):
            return {"success": True, "results": []}

        async def fake_add_context(**kwargs):
            return {"success": True, "context_id": "ctx-1"}

        monkeypatch.setattr(mcp_server_http, "get_context", fake_get_context)
        monkeypatch.setattr(mcp_server_http, "search_context", fake_search_context)
        monkeypatch.setattr(mcp_server_http, "add_context", fake_add_context)

        async def call():
            transport = httpx.ASGITransport(app=app)
            async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
                get_resp = await client.post(
                    "/tools/get-context",
                    json={"arguments": {"context_id": "ctx"}},
                    headers={"X-Workspace-ID": "ws"},
                )
                search_resp = await client.post(
                    "/tools/search-context",
                    json={"arguments": {"query": "hi"}},
                    headers={"X-Workspace-ID": "ws"},
                )
                add_resp = await client.post(
                    "/tools/add-context",
                    json={
                        "arguments": {
                            "name": "Doc",
                            "context_type": "document",
                            "content": {"text": "body"},
                        }
                    },
                    headers={"X-Workspace-ID": "ws"},
                )
                return get_resp.json(), search_resp.json(), add_resp.json()

        get_payload, search_payload, add_payload = run_async(call())
        assert get_payload["success"] is True
        assert search_payload["success"] is True
        assert add_payload["success"] is True

    def test_fastapi_root_endpoint(self):
        # 기대: 루트 경로는 API 버전을 반환한다.
        async def call():
            transport = httpx.ASGITransport(app=app)
            async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
                response = await client.get("/")
                return response.json()

        payload = run_async(call())
        assert payload["version"] == "2.0.0"
