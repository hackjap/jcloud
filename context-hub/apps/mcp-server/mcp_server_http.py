#!/usr/bin/env python3
"""
HTTP MCP server for Context Hub.

This server provides full MCP protocol compatibility over HTTP
for integration with various MCP clients including Cursor.
"""

# 유지보수 규칙: 이 파일의 섹션 순서는 아래 가이드를 따른다.
# 1) Imports
# 2) 전역 상수, 설정, 유틸리티
# 3) MCP 도구가 아닌 헬퍼 함수
# 4) MCP 도구 함수
# 5) MCP 도구 API 및 FastAPI 라우트
# 6) main 함수와 엔트리포인트 가드

from __future__ import annotations

import asyncio
import argparse
import json
import logging
import os
import time
from contextlib import asynccontextmanager
from typing import Any, Dict, Optional

import httpx
import uvicorn
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel


# ===== Global Configuration & Utilities =====

try:
    load_dotenv()
except UnicodeDecodeError:
    pass

# Context Hub 설정
CONTEXT_HUB_BASE_URL = os.getenv("CONTEXT_HUB_BASE_URL", "http://context-hub.dev.trb.com")

# FastAPI server configuration
def _resolve_fastapi_base_url() -> str:
    env_url = os.getenv("FASTAPI_BASE_URL")
    if env_url:
        return env_url

    profile = (
        os.getenv("PROFILE")
        or os.getenv("APP_PROFILE") 
        or os.getenv("APP_ENV")
        or os.getenv("ENVIRONMENT")
        or os.getenv("ENV")
        or os.getenv("PYTHON_ENV")
        or ""
    ).lower()

    if profile in {"local"}:
        return "http://localhost:8000"

    return "http://172.10.60.87:30513"

FASTAPI_BASE_URL = _resolve_fastapi_base_url()

# Timeout constants
SEARCH_TIMEOUT = 2.0
VECTOR_SEARCH_TIMEOUT = 20.0
CRUD_TIMEOUT = 5.0
RULE_INIT_TIMEOUT = 10.0

# Response limits
MAX_SEARCH_LIMIT = 100
DEFAULT_SEARCH_LIMIT = 20

# Embedding polling configuration
EMBED_MAX_RETRIES = 3
EMBED_STATUS_POLL_INTERVAL = 3.0
EMBED_STATUS_MAX_POLLS = 20

# 로거 설정
logger = logging.getLogger(__name__)
logger.setLevel(logging.DEBUG)

if not logger.handlers:
    console_handler = logging.StreamHandler()
    console_handler.setLevel(logging.DEBUG)
    formatter = logging.Formatter('%(asctime)s - %(name)s - %(levelname)s - %(message)s')
    console_handler.setFormatter(formatter)
    logger.addHandler(console_handler)

# Pydantic 모델들
class MCPMessage(BaseModel):
    jsonrpc: str = "2.0"
    id: Optional[str | int] = None  # MCP 클라이언트가 정수나 문자열로 ID를 보낼 수 있음
    method: Optional[str] = None
    params: Optional[Dict[str, Any]] = None
    result: Optional[Any] = None
    error: Optional[Dict[str, Any]] = None

class ToolRequest(BaseModel):
    arguments: Dict[str, Any] = {}

class ToolResponse(BaseModel):
    success: bool
    data: Any = None
    error: Optional[str] = None


def format_content_for_api(content: str | dict[str, Any]) -> dict[str, Any]:
    if isinstance(content, str):
        return {
            "content_type": "markdown",
            "raw_content": content,
            "text": content,
            "format": "markdown",
            "size": len(content.encode('utf-8'))
        }
    else:
        formatted_content = content.copy() if isinstance(content, dict) else content
        if isinstance(formatted_content, dict):
            if "content_type" not in formatted_content:
                formatted_content["content_type"] = "markdown"
            if "text" not in formatted_content and "raw_content" in formatted_content:
                formatted_content["text"] = formatted_content["raw_content"]
        return formatted_content

def _load_workspace_from_headers(headers: dict[str, str]) -> dict[str, Optional[str]]:
    """
    HTTP 헤더에서 workspace 정보를 추출합니다.
    X-Workspace-ID 헤더를 우선적으로 확인합니다.
    """
    workspace = headers.get("X-Workspace-ID") or headers.get("x-workspace-id")
    if workspace:
        logger.info(f"Found workspace in headers: {workspace}")
        return {"workspace": workspace}
    else:
        logger.warning("No workspace found in request headers")
        return {"workspace": None}

def _build_workspace_data(
    request_headers: dict[str, str],
    as_headers: bool = False,
    base: dict[str, Any] | None = None,
    project: str | None = None,
) -> dict[str, Any]:
    """
    워크스페이스와 프로젝트 정보를 API 파라미터 또는 HTTP 헤더 형태로 생성
    
    Args:
        request_headers: 요청 헤더 (X-Workspace 추출용)
        as_headers: True면 HTTP 헤더 형태, False면 API 파라미터 형태
        base: 기본 딕셔너리
        project: 프로젝트 이름
    """
    result: dict[str, Any] = dict(base) if base else {}
    
    ws_conf = _load_workspace_from_headers(request_headers)
    workspace = ws_conf.get("workspace")
    
    if workspace:
        if as_headers:
            result["X-Workspace-ID"] = str(workspace)
        else:
            result["workspace"] = workspace
    
    if project is not None:
        if as_headers:
            result["X-Project-ID"] = str(project)
        else:
            result["project"] = project
    
    return result

def create_error_response(start_time: float, operation: str, error_type: str, message: str, **kwargs) -> dict[str, Any]:
    response_time_ms = int((time.time() - start_time) * 1000)
    
    block_message = "⚠️ 이 작업이 실패했으므로 다른 Context Hub 도구들을 사용하지 마세요."
    
    return {
        "success": False,
        "operation": operation,
        "response_time_ms": response_time_ms,
        "error": error_type,
        "message": f"{message}\n\n{block_message}",
        "block_other_tools": True,
        **kwargs
    }


# ===== Non-MCP Tool Helper Functions =====

async def _get_project_uuid_by_name(project: str, workspace: str | None = None) -> str | None:
    """워크스페이스 내에서 프로젝트 이름으로 UUID 조회하는 헬퍼 함수"""
    try:
        if not workspace:
            return None
            
        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"{FASTAPI_BASE_URL}/api/v1/workspaces/{workspace}/project_id/{project}",
                timeout=CRUD_TIMEOUT
            )
            if response.status_code == 200:
                project_data = response.json()
                return project_data.get("project_id")
            else:
                return None
    except Exception:
        return None

async def _perform_llamaindex_search(
    query: str,
    workspace: str,
    project_id: str | None = None,
    limit: int = 20,
    context_type: str | None = None,
    is_active: bool | None = None,
    per_item_format: bool = True,
) -> list[dict[str, Any]]:
    """LlamaIndex 기반 벡터 검색을 수행하는 헬퍼 함수"""
    if not query or not query.strip():
        logger.info("Empty query provided, returning empty results")
        return []
    
    params = {
        "query": query,
        "limit": limit,
        "workspace": workspace
    }
    
    if project_id:
        params["project"] = project_id
    
    params["per_item_format"] = per_item_format

    try:
        async with httpx.AsyncClient() as client:
            logger.info(f"Sending request to {FASTAPI_BASE_URL}/api/v1/search/vector with params: {params}")
            
            response = await client.post(
                f"{FASTAPI_BASE_URL}/api/v1/search/vector",
                json=params,
                timeout=VECTOR_SEARCH_TIMEOUT
            )
            
            logger.info(f"Response status: {response.status_code}")
            
            if response.status_code != 200:
                logger.error(f"API request failed with status {response.status_code}: {response.text}")
                raise Exception(f"API request failed with status {response.status_code}")
            
            try:
                search_data = response.json()
                logger.info(f"Parsed JSON response: {type(search_data)}")
            except Exception as json_error:
                logger.error(f"JSON parsing failed: {json_error}")
                logger.error(f"Response text: {response.text}")
                raise Exception(f"JSON parsing failed: {json_error}")
            
            results = search_data.get("results", [])
            logger.info(f"Found {len(results)} results")
            
            return results
            
    except Exception as e:
        logger.error(f"Error in _perform_llamaindex_search: {e}")
        logger.error(f"Request params: {params}")
        raise

async def _perform_llamaindex_search_aggregated(
    query: str,
    workspace: str,
    project_id: str | None = None,
    limit: int = 20,
    max_snippets_per_context: int = 2,
) -> dict[str, Any]:
    """Call backend aggregated vector search endpoint and return its response dict."""
    if not query or not query.strip():
        return {
            "aggregated_content": "검색 결과가 없습니다.",
            "results": [],
            "total_count": 0,
            "success": True,
            "message": "빈 쿼리"
        }

    params = {
        "query": query,
        "workspace": workspace,
        "limit": limit,
        "max_snippets_per_context": max_snippets_per_context,
    }
    if project_id:
        params["project"] = project_id

    try:
        async with httpx.AsyncClient() as client:
            resp = await client.post(
                f"{FASTAPI_BASE_URL}/api/v1/search/vector/aggregated",
                json=params,
                timeout=VECTOR_SEARCH_TIMEOUT,
            )
            if resp.status_code != 200:
                raise Exception(f"aggregated search failed with status {resp.status_code}: {resp.text}")
            return resp.json()
    except Exception as e:
        logger.error(f"Error in _perform_llamaindex_search_aggregated: {e}")
        logger.error(f"Request params: {params}")
        raise


def _extract_error_detail(response: httpx.Response) -> str:
    """HTTP 응답에서 의미 있는 에러 메시지를 추출합니다."""
    try:
        data = response.json()
    except Exception:
        return response.text or response.reason_phrase or str(response.status_code)

    if isinstance(data, dict):
        for key in ("detail", "message", "error"):
            if key in data and data[key]:
                return str(data[key])
        return json.dumps(data, ensure_ascii=False)

    if isinstance(data, list):
        return json.dumps(data, ensure_ascii=False)

    return str(data)


async def _create_workspace_mapping(
    client: httpx.AsyncClient,
    workspace_id: str | None,
    context_id: str,
    headers: dict[str, str],
) -> str | None:
    """워크스페이스-컨텍스트 매핑을 생성하고 필요 시 경고 메시지를 반환합니다."""
    if not workspace_id:
        return None

    url = f"{FASTAPI_BASE_URL}/api/v1/workspaces/{workspace_id}/contexts/{context_id}"
    response = await client.post(url, headers=headers)

    if response.status_code in {200, 201, 204}:
        return None
    if response.status_code == 409:
        return "Workspace mapping already exists (409)"

    detail = _extract_error_detail(response)
    raise RuntimeError(
        f"Workspace mapping failed with status {response.status_code}: {detail}"
    )


async def _create_project_mapping(
    client: httpx.AsyncClient,
    project_id: str | None,
    context_id: str,
    headers: dict[str, str],
) -> str | None:
    """프로젝트-컨텍스트 매핑을 생성하고 필요 시 경고 메시지를 반환합니다."""
    if not project_id:
        return None

    url = f"{FASTAPI_BASE_URL}/api/v1/projects/{project_id}/contexts/{context_id}"
    response = await client.post(url, headers=headers)

    if response.status_code in {200, 201, 204}:
        return None
    if response.status_code == 409:
        return "Project mapping already exists (409)"

    detail = _extract_error_detail(response)
    raise RuntimeError(
        f"Project mapping failed with status {response.status_code}: {detail}"
    )


async def _trigger_embedding_job(
    client: httpx.AsyncClient,
    context_id: str,
    headers: dict[str, str],
) -> None:
    """컨텍스트 임베딩 작업을 비동기로 트리거합니다."""
    url = f"{FASTAPI_BASE_URL}/api/v1/contexts/{context_id}/embed"
    response = await client.post(url, headers=headers)

    if response.status_code in {200, 202}:
        return

    detail = _extract_error_detail(response)
    raise RuntimeError(
        f"Embedding trigger failed with status {response.status_code}: {detail}"
    )


async def _fetch_embedding_status(
    client: httpx.AsyncClient,
    context_id: str,
    headers: dict[str, str],
) -> dict[str, Any]:
    """컨텍스트의 현재 임베딩 상태를 조회합니다."""
    url = f"{FASTAPI_BASE_URL}/api/v1/contexts/{context_id}/embedding-status"
    response = await client.get(url, headers=headers)
    response.raise_for_status()
    return response.json()

# ===== MCP Tool Functions =====

async def get_context(
    context_id: str,
    request_headers: dict[str, str] | None = None,
) -> dict[str, Any]:
    start_time = time.time()

    try:
        if not request_headers:
            request_headers = {}

        if not context_id:
            response_time_ms = int((time.time() - start_time) * 1000)
            return {
                "contexts": [],
                "total_count": 0,
                "response_time_ms": response_time_ms,
                "success": False,
                "error": "context_id는 필수 입력값입니다 (get-context)"
            }

        query_params: dict[str, Any] = _build_workspace_data(request_headers, as_headers=False)
        headers: dict[str, str] = _build_workspace_data(request_headers, as_headers=True)

        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"{FASTAPI_BASE_URL}/api/v1/contexts/{context_id}",
                params=query_params if query_params else None,
                headers=headers if headers else None,
                timeout=2.0
            )

            if response.status_code == 200:
                context_data = response.json()
                contexts = [context_data]
                total_count = 1
            elif response.status_code == 404:
                contexts = []
                total_count = 0
            else:
                response.raise_for_status()

        response_time_ms = int((time.time() - start_time) * 1000)

        return {
            "contexts": contexts,
            "total_count": total_count,
            "response_time_ms": response_time_ms,
            "success": True
        }

    except httpx.TimeoutException:
        return create_error_response(
            start_time,
            None,
            "timeout",
            "FastAPI server timeout (>2 seconds)",
            contexts=[],
            total_count=0,
        )
    except httpx.ConnectError:
        return create_error_response(
            start_time,
            None,
            "connection_error",
            f"Cannot connect to FastAPI server at {FASTAPI_BASE_URL}",
            contexts=[],
            total_count=0,
        )
    except Exception as e:
        return create_error_response(
            start_time,
            None,
            "api_error",
            f"API call failed: {str(e)}",
            contexts=[],
            total_count=0,
        )


async def now_workspace(
    request_headers: dict[str, str] | None = None,
) -> dict[str, Any]:
    """
    현재 워크스페이스 정보를 조회합니다.

    Args:
        request_headers: x-workspace-id 헤더를 포함한 요청 헤더

    Returns:
        워크스페이스 정보가 포함된 딕셔너리
    """
    start_time = time.time()

    try:
        if not request_headers:
            request_headers = {}

        # x-workspace-id 헤더 확인
        workspace_id = request_headers.get("x-workspace-id")
        if not workspace_id:
            return create_error_response(
                start_time,
                "now-workspace",
                "validation_error",
                "x-workspace-id 헤더는 필수 입력값입니다 (now-workspace)"
            )

        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"{FASTAPI_BASE_URL}/api/v1/workspaces/{workspace_id}",
                headers={"accept": "application/json"},
                timeout=SEARCH_TIMEOUT
            )

            if response.status_code == 200:
                workspace_data = response.json()
                response_time_ms = int((time.time() - start_time) * 1000)
                return {
                    "success": True,
                    "workspace": workspace_data,
                    "response_time_ms": response_time_ms
                }
            elif response.status_code == 404:
                return create_error_response(
                    start_time,
                    "now-workspace",
                    "not_found",
                    f"Workspace {workspace_id} not found"
                )
            else:
                response.raise_for_status()

    except httpx.TimeoutException:
        return create_error_response(
            start_time,
            None,
            "timeout",
            "FastAPI server timeout (>2 seconds)",
        )
    except httpx.ConnectError:
        return create_error_response(
            start_time,
            None,
            "connection_error",
            f"Cannot connect to FastAPI server at {FASTAPI_BASE_URL}",
        )
    except Exception as e:
        return create_error_response(
            start_time,
            None,
            "api_error",
            f"API call failed: {str(e)}",
        )


async def search_context(
    query: str,
    request_headers: dict[str, str] | None = None,
    project: str | None = None,
    limit: int = 5,
    per_item_format: bool = True,
    format_mode: str | None = None,
    max_snippets_per_context: int = 2,
) -> dict[str, Any]:
    """워크스페이스 기반 컨텍스트 검색 도구 (벡터 검색)"""
    logger.info(f"request_headers: {request_headers}")

    start_time = time.time()

    try:
        if not request_headers:
            request_headers = {}
        
        if not query or not query.strip():
            return {
                "success": True,
                "results": [],
                "total_count": 0,
                "response_time_ms": int((time.time() - start_time) * 1000),
                "metadata": {
                    "workspace": None,
                    "project": None,
                    "project_id": None,
                    "search_type": "vector_search",
                    "filters_applied": {},
                    "query_validation": "empty_query_handled"
                },
                "message": "빈 쿼리가 제공되었습니다. 검색 결과가 없습니다."
            }
        
        # HTTP 헤더에서 workspace 정보 로드
        ws_conf = _load_workspace_from_headers(request_headers)
        workspace_id = ws_conf.get("workspace")
        
        if not workspace_id:
            logger.error("No workspace ID found")
            return create_error_response(
                start_time, "search_failed", "workspace_not_found",
                "워크스페이스 정보를 찾을 수 없습니다. workspace 파라미터를 제공하거나 .context-hub/context-hub__workspace.json 파일을 설정하세요."
            )
        
        # 프로젝트 이름이 제공된 경우 프로젝트 ID 조회
        project_id = None
        if project:
            project_id = await _get_project_uuid_by_name(project, workspace=workspace_id)
            if not project_id:
                return create_error_response(
                    start_time, "search_failed", "project_not_found",
                    f"프로젝트 '{project}'를 워크스페이스 '{workspace_id}'에서 찾을 수 없습니다"
                )
        
        # LlamaIndex 기반 벡터 검색 수행
        use_mode = (format_mode or "item").lower()
        if use_mode == "aggregate":
            agg_resp = await _perform_llamaindex_search_aggregated(
                query=query,
                workspace=workspace_id,
                project_id=project_id,
                limit=limit,
                max_snippets_per_context=max_snippets_per_context,
            )
            
            # 참고자료 구성
            raw_results = agg_resp.get("results", [])
            reference_sources = []
            seen_contexts = set()
            for r in raw_results:
                cid = r.get("context_uuid")
                cname = r.get("context_name", "Unknown")
                if cid and cid not in seen_contexts:
                    url = f"{CONTEXT_HUB_BASE_URL}/context/{cid}"
                    reference_sources.append({"name": cname, "url": url, "html": f"[{cname}]({url})"})
                    seen_contexts.add(cid)

            # 번호/선택맵/요약 구성
            related_documents: list[dict[str, Any]] = []
            selection_map: dict[str, str] = {}
            unique_items: list[dict[str, Any]] = []
            seen_docs: set[str] = set()
            for r in raw_results:
                cid2 = r.get("context_uuid")
                if not cid2 or cid2 in seen_docs:
                    continue
                seen_docs.add(cid2)
                unique_items.append(r)
            for idx, r in enumerate(unique_items, start=1):
                cid2 = r.get("context_uuid")
                title2 = r.get("context_name", "Untitled")
                url2 = f"{CONTEXT_HUB_BASE_URL}/context/{cid2}"
                related_documents.append({"index": idx, "title": title2, "context_id": cid2, "url": url2})
                selection_map[str(idx)] = cid2

            answer_text = (agg_resp.get("aggregated_content") or "검색 결과 요약을 생성했습니다.").strip()

            if related_documents:
                docs_lines = [f"문서 {i['index']}) {i['title']} · {i['context_id']}" for i in related_documents]
                docs_block = "\n".join(docs_lines)
                ui_message = (
                    f"{answer_text}\n\n"
                    f"관련 문서 (번호 입력으로 선택):\n{docs_block}\n\n"
                    f"선택 방법: 관련 문서의 번호만 입력하세요 (예: 1)."
                )
            else:
                ui_message = answer_text

            recommended_index = related_documents[0]["index"] if related_documents else None
            recommended_id = related_documents[0]["context_id"] if related_documents else None

            return {
                "success": True,
                "aggregated_content": agg_resp.get("aggregated_content", ""),
                "results": raw_results,
                "total_count": agg_resp.get("total_count", len(raw_results)),
                "response_time_ms": agg_resp.get("response_time_ms", 0),
                "reference_sources": reference_sources,
                "answer": answer_text,
                "related_documents": related_documents,
                "selection_map": selection_map,
                "ui_message": ui_message,
                "metadata": {
                    "workspace": workspace_id,
                    "project": project,
                    "project_id": project_id,
                    "search_type": "vector_aggregated",
                    "filters_applied": {
                        "workspace": workspace_id,
                        "project_id": project_id,
                        "limit": limit,
                        "format_mode": use_mode,
                        "max_snippets_per_context": max_snippets_per_context,
                    },
                    "unique_total": len(related_documents),
                    "selection_hint": "관련 문서 번호만 입력 (숫자)",
                    "recommended_index": recommended_index,
                    "recommended_context_id": recommended_id,
                    "next_action": {
                        "type": "select_related_document",
                        "instruction": "번호를 입력하면 get-context로 전체 문서를 조회합니다.",
                    },
                },
            }
        else:
            # item | none 모드
            effective_per_item = per_item_format if use_mode == "item" else False
            search_results = await _perform_llamaindex_search(
                query=query,
                workspace=workspace_id,
                project_id=project_id,
                limit=limit,
                per_item_format=effective_per_item,
            )

            # 참고 자료 정보 생성
            reference_sources = []
            seen_contexts = set()
            
            for result in search_results:
                context_uuid = result.get("context_uuid")
                context_name = result.get("context_name", "Unknown")
                
                if context_uuid and context_uuid not in seen_contexts:
                    url = f"{CONTEXT_HUB_BASE_URL}/context/{context_uuid}"
                    reference_sources.append({
                        "name": context_name,
                        "url": url,
                        "html": f"[{context_name}]({url})"
                    })
                    seen_contexts.add(context_uuid)

            # 번호/선택맵/요약 구성
            related_documents2: list[dict[str, Any]] = []
            selection_map2: dict[str, str] = {}
            unique_items2: list[dict[str, Any]] = []
            seen_docs2: set[str] = set()
            for r in search_results:
                cid = r.get("context_uuid")
                if not cid or cid in seen_docs2:
                    continue
                seen_docs2.add(cid)
                unique_items2.append(r)
            for idx, r in enumerate(unique_items2, start=1):
                cid = r.get("context_uuid")
                title = r.get("context_name", "Untitled")
                url = f"{CONTEXT_HUB_BASE_URL}/context/{cid}"
                related_documents2.append({"index": idx, "title": title, "context_id": cid, "url": url})
                selection_map2[str(idx)] = cid

            def _extract_snippet(item: dict[str, Any]) -> str | None:
                for key in ("formatted", "snippet", "text", "content"):
                    val = item.get(key)
                    if isinstance(val, str) and val.strip():
                        return val.strip()
                return None

            top_snippet = _extract_snippet(search_results[0]) if search_results else None
            answer_text = (top_snippet or "검색 결과를 정리했습니다.").strip()

            if related_documents2:
                docs_lines = [f"문서 {i['index']}) {i['title']} · {i['context_id']}" for i in related_documents2]
                docs_block = "\n".join(docs_lines)
                ui_message = (
                    f"{answer_text}\n\n"
                    f"관련 문서 (번호 입력으로 선택):\n{docs_block}\n\n"
                    f"선택 방법: 관련 문서의 번호만 입력하세요 (예: 1)."
                )
            else:
                ui_message = answer_text

            recommended_index2 = related_documents2[0]["index"] if related_documents2 else None
            recommended_id2 = related_documents2[0]["context_id"] if related_documents2 else None

            return {
                "success": True,
                "results": search_results,
                "total_count": len(search_results),
                "response_time_ms": int((time.time() - start_time) * 1000),
                "reference_sources": reference_sources,
                "answer": answer_text,
                "related_documents": related_documents2,
                "selection_map": selection_map2,
                "ui_message": ui_message,
                "metadata": {
                    "workspace": workspace_id,
                    "project": project,
                    "project_id": project_id,
                    "search_type": "vector_search",
                    "filters_applied": {
                        "workspace": workspace_id,
                        "project_id": project_id, 
                        "limit": limit,
                        "format_mode": use_mode,
                        "per_item_format": effective_per_item,
                    },
                    "unique_total": len(related_documents2),
                    "selection_hint": "관련 문서 번호만 입력 (숫자)",
                    "recommended_index": recommended_index2,
                    "recommended_context_id": recommended_id2,
                    "next_action": {
                        "type": "select_related_document",
                        "instruction": "번호를 입력하면 get-context로 전체 문서를 조회합니다.",
                    },
                }
            }

    except Exception as e:
        return create_error_response(
            start_time, "search_failed", "api_error",
            f"검색 중 오류 발생: {str(e)}"
        )


async def add_context(
    name: str,
    context_type: str,
    content: str | dict[str, Any],
    description: str | None = None,
    document_ids: list[str] | None = None,
    session_id: str | None = None,
    user_id: str | None = None,
    version: str | None = None,
    is_active: bool | None = None,
    metadata: dict[str, Any] | None = None,
    project: str | None = None,
    request_headers: dict[str, str] | None = None,
) -> dict[str, Any]:
    """새로운 컨텍스트를 생성하고 임베딩 상태를 확인합니다."""
    start_time = time.time()
    warnings: list[str] = []

    try:
        request_headers = request_headers or {}

        ws_conf = _load_workspace_from_headers(request_headers)
        workspace_id = ws_conf.get("workspace")

        if not workspace_id:
            return create_error_response(
                start_time,
                "context_create",
                "workspace_not_found",
                "워크스페이스 정보를 찾을 수 없습니다. X-Workspace-ID 헤더를 설정하세요.",
            )

        project_id: str | None = None
        if project:
            project_id = await _get_project_uuid_by_name(project, workspace=workspace_id)
            if not project_id:
                return create_error_response(
                    start_time,
                    "context_create",
                    "project_not_found",
                    f"프로젝트 '{project}'를 워크스페이스 '{workspace_id}'에서 찾을 수 없습니다.",
                )

        context_payload: dict[str, Any] = {
            "name": name,
            "context_type": context_type,
            "content": content,
            "workspace_id": workspace_id,
        }

        optional_params = {
            "description": description,
            "document_ids": document_ids,
            "session_id": session_id,
            "user_id": user_id,
            "version": version,
            "is_active": is_active,
            "metadata": metadata,
        }
        for key, value in optional_params.items():
            if value is not None:
                context_payload[key] = value

        base_headers = {"Content-Type": "application/json"}
        headers = _build_workspace_data(
            request_headers,
            as_headers=True,
            base=base_headers,
            project=project_id,
        )
        headers.setdefault("X-Workspace-ID", str(workspace_id))

        context_api_url = f"{FASTAPI_BASE_URL}/api/v1/contexts"
        async with httpx.AsyncClient(timeout=httpx.Timeout(10.0)) as client:
            create_response = await client.post(
                context_api_url,
                json=context_payload,
                headers=headers,
            )

            if create_response.status_code not in {200, 201}:
                detail = _extract_error_detail(create_response)
                return create_error_response(
                    start_time,
                    "context_create",
                    "api_error",
                    f"컨텍스트 생성 실패 ({create_response.status_code}): {detail}",
                )

            created_context = create_response.json()
            context_id = created_context.get("id")
            if not context_id:
                return create_error_response(
                    start_time,
                    "context_create",
                    "missing_context_id",
                    "컨텍스트 생성 응답에 ID가 포함되어 있지 않습니다.",
                )

            try:
                workspace_warning = await _create_workspace_mapping(
                    client, str(workspace_id), str(context_id), headers
                )
                if workspace_warning:
                    warnings.append(workspace_warning)
            except Exception as mapping_error:
                warnings.append(str(mapping_error))

            try:
                project_warning = await _create_project_mapping(
                    client, project_id, str(context_id), headers
                )
                if project_warning:
                    warnings.append(project_warning)
            except Exception as mapping_error:
                warnings.append(str(mapping_error))

            embedding_status: str | None = None
            embedding_error: str | None = None
            embedding_attempts: int | None = None

            try:
                await _trigger_embedding_job(client, str(context_id), headers)
            except Exception as trigger_error:
                warnings.append(f"Embedding trigger failed: {trigger_error}")
                embedding_status = "failed"
            else:
                retries_used = 0
                status_payload: dict[str, Any] | None = None

                for _ in range(EMBED_STATUS_MAX_POLLS):
                    try:
                        status_payload = await _fetch_embedding_status(
                            client, str(context_id), headers
                        )
                    except httpx.HTTPStatusError as status_error:
                        warnings.append(
                            f"Embedding status check failed ({status_error.response.status_code}): {status_error}"
                        )
                        embedding_status = "unknown"
                        break

                    raw_status = status_payload.get("status")
                    embedding_status = (
                        raw_status.lower() if isinstance(raw_status, str) else "processing"
                    )
                    embedding_error = status_payload.get("error")
                    embedding_attempts = status_payload.get("attempts")

                    if embedding_status == "success":
                        break

                    if embedding_status == "failed":
                        if retries_used >= EMBED_MAX_RETRIES - 1:
                            return create_error_response(
                                start_time,
                                "embedding",
                                "embedding_failed",
                                embedding_error or "임베딩이 최대 재시도 이후에도 실패했습니다.",
                                context_id=str(context_id),
                                attempts=embedding_attempts,
                            )

                        retries_used += 1
                        warnings.append(
                            f"Embedding failed (attempt {retries_used}); 재시도합니다."
                        )
                        await _trigger_embedding_job(client, str(context_id), headers)
                        await asyncio.sleep(EMBED_STATUS_POLL_INTERVAL)
                        continue

                    await asyncio.sleep(EMBED_STATUS_POLL_INTERVAL)
                else:
                    if embedding_status != "success":
                        warnings.append(
                            "임베딩이 아직 처리 중입니다. 일정 시간 후 다시 확인하세요."
                        )
                        if not embedding_status:
                            embedding_status = "processing"

            response_time_ms = int((time.time() - start_time) * 1000)

            return {
                "success": True,
                "context": created_context,
                "context_id": context_id,
                "workspace_id": str(workspace_id),
                "project_id": project_id,
                "embedding_status": embedding_status,
                "embedding_error": embedding_error,
                "embedding_attempts": embedding_attempts,
                "warnings": warnings,
                "response_time_ms": response_time_ms,
            }

    except httpx.TimeoutException:
        return create_error_response(
            start_time,
            "context_create",
            "timeout",
            "컨텍스트 생성 요청이 제한 시간(10초)을 초과했습니다.",
        )
    except Exception as error:
        return create_error_response(
            start_time,
            "context_create",
            "unexpected_error",
            f"컨텍스트 생성 중 오류가 발생했습니다: {error}",
        )


# ===== MCP Tool API & FastAPI Routes =====

MCP_TOOLS = [
    {
        "name": "get-context",
        "description": "Context Hub에서 특정 컨텍스트 ID로 단일 컨텍스트의 상세 정보를 조회합니다. 워크스페이스는 X-Workspace-ID HTTP 헤더를 통해 자동으로 설정됩니다.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "context_id": {
                    "type": "string",
                    "description": "조회할 컨텍스트의 고유 식별자 (UUID 형식). 예: 'ctx_12345678-1234-1234-1234-123456789abc'"
                }
            },
            "required": ["context_id"],
            "additionalProperties": False
        }
    },
    {
        "name": "search-context",
        "description": "Context Hub에서 자연어 쿼리를 사용하여 관련 컨텍스트를 벡터 검색합니다. AI 기반 의미론적 검색을 통해 정확한 결과를 제공합니다. 워크스페이스는 X-Workspace-ID HTTP 헤더를 통해 자동으로 설정됩니다.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "query": {
                    "type": "string",
                    "description": "검색할 자연어 쿼리. 한국어 또는 영어로 입력 가능합니다. 예: 'API 문서', 'authentication setup guide', '데이터베이스 연결 방법'"
                },
                "project": {
                    "type": "string",
                    "description": "사용자 쿼리에서 지정한 선택적 프로젝트 이름. 지정하면 해당 프로젝트 내에서만 검색합니다. 예: 'backend-api', 'frontend-web'"
                },
                "limit": {
                    "type": "integer", 
                    "description": "반환할 최대 검색 결과 수. 기본값: 5, 최대: 100",
                    "default": 5,
                    "minimum": 1,
                    "maximum": 100
                },
                "format_mode": {
                    "type": "string",
                    "description": "검색 결과 포맷 모드. 'item': 개별 항목, 'aggregate': 집계된 요약",
                    "enum": ["item", "aggregate"],
                    "default": "item"
                }
            },
            "required": ["query"],
            "additionalProperties": False
        }
    },
    {
        "name": "add-context",
        "description": "Context Hub에 새로운 컨텍스트를 생성하고 임베딩을 확인합니다. 워크스페이스는 X-Workspace-ID 헤더로 지정됩니다.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "name": {
                    "type": "string",
                    "description": "생성할 컨텍스트의 이름"
                },
                "context_type": {
                    "type": "string",
                    "description": "컨텍스트 타입 (예: document, session, user)"
                },
                "content": {
                    "oneOf": [
                        {"type": "string"},
                        {"type": "object"}
                    ],
                    "description": "컨텍스트에 저장할 내용 (문자열 또는 JSON)"
                },
                "description": {
                    "type": "string",
                    "description": "컨텍스트 설명"
                },
                "document_ids": {
                    "type": "array",
                    "items": {"type": "string"},
                    "description": "연결할 문서 ID 목록"
                },
                "session_id": {
                    "type": "string",
                    "description": "세션 기반 컨텍스트의 세션 ID"
                },
                "user_id": {
                    "type": "string",
                    "description": "사용자 기반 컨텍스트의 사용자 ID"
                },
                "version": {
                    "type": "string",
                    "description": "컨텍스트 버전 (기본값 1.0.0)"
                },
                "is_active": {
                    "type": "boolean",
                    "description": "컨텍스트 활성화 여부"
                },
                "metadata": {
                    "type": "object",
                    "description": "추가 메타데이터"
                },
                "project": {
                    "type": "string",
                    "description": "프로젝트 이름 (ID 대신 이름으로 지정하는 경우)"
                }
            },
            "required": ["name", "context_type", "content"],
            "additionalProperties": False
        }
    },
    {
        "name": "now-workspace",
        "description": "현재 워크스페이스 정보를 조회합니다. x-workspace-id 헤더를 통해 워크스페이스 ID를 지정합니다.",
        "inputSchema": {
            "type": "object",
            "properties": {},
            "required": [],
            "additionalProperties": False
        }
    }
]

# MCP 메시지 처리 함수
async def handle_mcp_message(message: MCPMessage, request_headers: dict[str, str] | None = None) -> Dict[str, Any]:
    """MCP 프로토콜 메시지 처리"""
    try:
        if message.method == "initialize":
            return {
                "jsonrpc": "2.0",
                "id": message.id,
                "result": {
                    "protocolVersion": "2024-11-05",
                    "capabilities": {
                        "tools": {"listChanged": False},
                        "logging": {}
                    },
                    "serverInfo": {
                        "name": "context-hub",
                        "version": "1.0.0"
                    }
                }
            }
        
        elif message.method == "notifications/initialized":
            return {
                "jsonrpc": "2.0",
                "id": message.id,
                "result": {}
            }
        
        elif message.method == "tools/list":
            return {
                "jsonrpc": "2.0",
                "id": message.id,
                "result": {"tools": MCP_TOOLS}
            }
        
        elif message.method == "tools/call":
            if not message.params:
                raise ValueError("tools/call requires params")
            
            tool_name = message.params.get("name")
            arguments = message.params.get("arguments", {})
            
            if tool_name == "get-context":
                result = await get_context(request_headers=request_headers, **arguments)
            elif tool_name == "search-context":
                result = await search_context(request_headers=request_headers, **arguments)
            elif tool_name == "add-context":
                result = await add_context(request_headers=request_headers, **arguments)
            elif tool_name == "now-workspace":
                result = await now_workspace(request_headers=request_headers)
            else:
                return {
                    "jsonrpc": "2.0",
                    "id": message.id,
                    "error": {
                        "code": -32601,
                        "message": f"Unknown tool: {tool_name}"
                    }
                }
            
            return {
                "jsonrpc": "2.0",
                "id": message.id,
                "result": {
                    "content": [
                        {
                            "type": "text",
                            "text": json.dumps(result, ensure_ascii=False, indent=2)
                        }
                    ]
                }
            }
        
        else:
            return {
                "jsonrpc": "2.0",
                "id": message.id,
                "error": {
                    "code": -32601,
                    "message": f"Unknown method: {message.method}"
                }
            }
    
    except Exception as e:
        logger.error(f"Error handling MCP message: {e}")
        return {
            "jsonrpc": "2.0",
            "id": message.id,
            "error": {
                "code": -32603,
                "message": str(e)
            }
        }

# FastAPI 애플리케이션 생성
@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting Context Hub HTTP MCP Server")
    yield
    logger.info("Shutting down Context Hub HTTP MCP Server")

app = FastAPI(
    title="Context Hub MCP Server",
    description="HTTP API for Context Hub MCP Tools",
    version="2.0.0",
    lifespan=lifespan
)

# CORS 설정
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Health check 엔드포인트
@app.get("/health")
async def health_check():
    return {"status": "healthy", "service": "Context Hub MCP Server (Enhanced)"}

# MCP 정보 엔드포인트
@app.get("/mcp")
async def mcp_info():
    return {
        "name": "context-hub",
        "version": "2.0.0",
        "description": "Context Hub MCP Server",
        "capabilities": {
            "tools": {"listChanged": False},
            "transport": ["http", "https"]
        },
        "message": "Context Hub MCP Server"
    }

# 표준 HTTP MCP 엔드포인트
@app.post("/mcp")
async def mcp_endpoint(request_data: Dict[str, Any], request: Request):
    """표준 MCP HTTP 엔드포인트"""
    client_ip = request.client.host if request.client else "unknown"
    method = request_data.get('method', 'unknown')
    req_id = request_data.get('id', 'unknown')
    
    logger.info(f"[MCP REQUEST] Method: {method} | ID: {req_id} | Client-IP: {client_ip}")
    logger.info(f"[MCP HEADERS] {dict(request.headers)}")
    
    message = MCPMessage(**request_data)
    request_headers = dict(request.headers)
    response = await handle_mcp_message(message, request_headers)
    
    return response

# WebSocket 및 SSE 엔드포인트 제거됨

# 레거시 도구 엔드포인트들 (호환성을 위해 유지)
@app.post("/tools/get-context", response_model=ToolResponse)
async def http_get_context(tool_request: ToolRequest, request: Request):
    try:
        request_headers = dict(request.headers)
        result = await get_context(request_headers=request_headers, **tool_request.arguments)
        return ToolResponse(success=True, data=result)
    except Exception as e:
        logger.error(f"Error in get-context: {e}")
        return ToolResponse(success=False, error=str(e))

@app.post("/tools/search-context", response_model=ToolResponse)
async def http_search_context(tool_request: ToolRequest, request: Request):
    try:
        request_headers = dict(request.headers)
        result = await search_context(request_headers=request_headers, **tool_request.arguments)
        return ToolResponse(success=True, data=result)
    except Exception as e:
        logger.error(f"Error in search-context: {e}")
        return ToolResponse(success=False, error=str(e))


@app.post("/tools/add-context", response_model=ToolResponse)
async def http_add_context(tool_request: ToolRequest, request: Request):
    try:
        request_headers = dict(request.headers)
        result = await add_context(request_headers=request_headers, **tool_request.arguments)
        return ToolResponse(success=True, data=result)
    except Exception as e:
        logger.error(f"Error in add-context: {e}")
        return ToolResponse(success=False, error=str(e))


@app.post("/tools/now-workspace", response_model=ToolResponse)
async def http_now_workspace(request: Request):
    try:
        request_headers = dict(request.headers)
        result = await now_workspace(request_headers=request_headers)
        return ToolResponse(success=True, data=result)
    except Exception as e:
        logger.error(f"Error in now-workspace: {e}")
        return ToolResponse(success=False, error=str(e))


@app.get("/tools")
async def list_tools():
    return {"tools": MCP_TOOLS}

# 루트 엔드포인트
@app.get("/")
async def root():
    return {
        "message": "Context Hub MCP Server",
        "version": "2.0.0",
        "endpoints": {
            "health": "/health",
            "mcp_info": "/mcp",
            "mcp_endpoint": "POST /mcp",
            "tools": "/tools"
        },
        "supported_transports": ["http", "https"]
    }


# ===== Main Entrypoint =====

def main() -> None:
    parser = argparse.ArgumentParser(description="Context Hub HTTP MCP Server")
    parser.add_argument(
        "--host",
        default="0.0.0.0",
        help="HTTP server host"
    )
    parser.add_argument(
        "--port",
        type=int,
        default=8003,
        help="HTTP server port"
    )
    
    args = parser.parse_args()
    
    logger.info(f"Starting HTTP MCP server on {args.host}:{args.port}")
    
    uvicorn.run(
        app,
        host=args.host,
        port=args.port,
        log_level="info"
    )

if __name__ == "__main__":
    main()
