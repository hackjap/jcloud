#!/usr/bin/env python3
"""
Standalone MCP server for Context Hub.

This script runs the MCP server independently from the FastAPI application,
suitable for integration with Cursor, Claude Desktop, or other MCP clients.

Follows fastMCP guide patterns for maximum compatibility.
"""

import os
import sys
import argparse

from fastmcp import FastMCP
from typing import Any

# Import common functions from mcp_server_http
from mcp_server_http import (
    logger,
    get_context as http_get_context,
    search_context as http_search_context,
)

# Create FastMCP server instance
mcp = FastMCP("Context Hub")

# Global workspace ID (will be set from command line args)
WORKSPACE_ID = None

def parse_args():
    """명령행 인수 파싱"""
    parser = argparse.ArgumentParser(description='Context Hub MCP Server (stdio)')
    parser.add_argument('-e', '--env', action='append', 
                       help='Environment variable in format KEY=VALUE (e.g., -e workspace-id=your-workspace)')
    return parser.parse_args()

def setup_workspace_from_args():
    """명령행 인수에서 workspace-id 설정"""
    global WORKSPACE_ID
    
    args = parse_args()
    
    if args.env:
        for env_var in args.env:
            if '=' in env_var:
                key, value = env_var.split('=', 1)
                if key.lower() == 'workspace-id' and value.strip():
                    WORKSPACE_ID = value.strip()
                    logger.info(f"Found workspace-id from command line: {WORKSPACE_ID}")
                    return
    
    # workspace-id가 제공되지 않은 경우 에러
    logger.error("workspace-id is required for stdio MCP server")
    print("Error: workspace-id is required for stdio MCP server", file=sys.stderr)
    print("Usage: python mcp_server.py -e workspace-id=<your-workspace-id>", file=sys.stderr)
    sys.exit(1)

def _build_stdio_workspace_headers() -> dict[str, str]:
    """stdio 전용 workspace 헤더 생성"""
    if not WORKSPACE_ID:
        raise RuntimeError("workspace-id not initialized")
    
    return {"X-Workspace-ID": WORKSPACE_ID}

@mcp.tool(name="get-context")
async def get_context(
    context_id: str,
) -> dict[str, Any]:
    """
    컨텍스트 허브에서 `context_id`로 단일 컨텍스트를 조회합니다.
    
    토큰 사용과 불필요한 데이터 전송을 최소화하기 위해, 이 도구는
    ID 기반의 단일 컨텍스트 조회만 지원합니다.
    
    매개변수
    - context_id: 조회할 컨텍스트의 ID (UUID 형식, 필수)
    
    반환
    - contexts: 컨텍스트 목록(길이 0 또는 1)
    - total_count: 조회된 컨텍스트 개수
    - response_time_ms: 총 응답 시간(ms)
    - success: 성공 여부
    - error: 오류 메시지(실패 시)
    """
    # stdio 환경에서는 환경변수로 workspace 헤더 생성 (필수)
    stdio_headers = _build_stdio_workspace_headers()
    
    # HTTP 버전 함수를 호출하되 stdio용 헤더 사용
    return await http_get_context(
        context_id=context_id,
        request_headers=stdio_headers
    )

@mcp.tool(name="search-context")
async def search_context(
    query: str,
    project: str | None = None,
    limit: int = 5,
    per_item_format: bool = True,
    format_mode: str | None = None,
    max_snippets_per_context: int = 2,
) -> dict[str, Any]:
    """워크스페이스 기반 컨텍스트 검색 도구 (벡터 검색)"""
    # stdio 환경에서는 환경변수로 workspace 헤더 생성 (필수)
    stdio_headers = _build_stdio_workspace_headers()
    
    # HTTP 버전 함수를 호출하되 stdio용 헤더 사용
    return await http_search_context(
        query=query,
        request_headers=stdio_headers,
        project=project,
        limit=limit,
        per_item_format=per_item_format,
        format_mode=format_mode,
        max_snippets_per_context=max_snippets_per_context
    )


def main() -> None:
    # 명령행 인수에서 workspace-id 설정 (필수)
    setup_workspace_from_args()
    
    # MCP 서버 실행
    mcp.run()

if __name__ == "__main__":
    main()