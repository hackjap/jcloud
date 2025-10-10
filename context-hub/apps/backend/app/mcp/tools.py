"""
MCP (Model Context Protocol) tools registration and handlers.

This module provides reusable MCP tool handlers for Context Hub backend.
Uses HTTP client to call FastAPI endpoints for consistency and DRY principle.
"""

import os
import time
from typing import Any
from uuid import UUID

import httpx


async def handle_search_context_hub(
    context_id: str | None = None,
) -> dict[str, Any]:
    """
    MCP tool handler for context hub search.

    Retrieve a single context by ID via FastAPI GET /api/v1/contexts/{context_id}.
    List queries are intentionally not supported to minimize token usage.

    Args:
        context_id: Specific context ID to retrieve


    Returns:
        Dict containing contexts, total_count, and response_time_ms

    Raises:
        Exception: Any HTTP or API errors
    """
    start_time = time.time()

    # Get FastAPI server URL from environment or default to localhost
    api_base_url = os.getenv("FASTAPI_BASE_URL", "http://localhost:8000")

    try:
        if not context_id:
            response_time_ms = int((time.time() - start_time) * 1000)
            return {
                "contexts": [],
                "total_count": 0,
                "response_time_ms": response_time_ms,
                "success": False,
                "error": "context_id is required",
            }

        async with httpx.AsyncClient(timeout=2.0) as client:
            response = await client.get(f"{api_base_url}/api/v1/contexts/{context_id}")
            response.raise_for_status()

            context_data = response.json()
            contexts = [context_data] if context_data else []
            total_count = 1 if context_data else 0

        response_time_ms = int((time.time() - start_time) * 1000)

        # Return in MCP-compatible format
        return {
            "contexts": contexts,
            "total_count": total_count,
            "response_time_ms": response_time_ms,
            "success": True,
        }

    except httpx.TimeoutException:
        response_time_ms = int((time.time() - start_time) * 1000)
        return {
            "contexts": [],
            "total_count": 0,
            "response_time_ms": response_time_ms,
            "success": False,
            "error": "API request timed out",
        }
    except httpx.HTTPStatusError as e:
        response_time_ms = int((time.time() - start_time) * 1000)
        return {
            "contexts": [],
            "total_count": 0,
            "response_time_ms": response_time_ms,
            "success": False,
            "error": f"API returned {e.response.status_code}: {e.response.text}",
        }
    except Exception as e:
        response_time_ms = int((time.time() - start_time) * 1000)
        return {
            "contexts": [],
            "total_count": 0,
            "response_time_ms": response_time_ms,
            "success": False,
            "error": str(e),
        }


async def handle_create_context_hub(
    name: str,
    context_type: str,
    content: str | dict[str, Any],
    description: str | None = None,
    document_ids: list[str] | None = None,
    session_id: str | None = None,
    user_id: str | None = None,
    version: str = "1.0.0",
    is_active: bool = True,
    metadata: dict[str, Any] | None = None,
    created_by: str | None = None,
) -> dict[str, Any]:
    """
    MCP tool handler for creating new contexts.

    새로운 컨텍스트를 생성하기 위한 MCP 도구입니다.
    FastAPI POST /api/v1/contexts/ 엔드포인트를 호출하여 일관성을 보장하고
    코드 중복을 방지합니다.

    Args:
        name: 컨텍스트 이름 (필수, 1-255자)
        context_type: 컨텍스트 타입 (document, session, user 중 하나)
        content: 컨텍스트 내용 (문자열 또는 JSON 객체)
        description: 컨텍스트 설명 (선택적)
        document_ids: 연결된 문서 ID 목록 (선택적, UUID 문자열 리스트)
        session_id: 세션 ID (세션 타입 컨텍스트에 필요)
        user_id: 사용자 ID (사용자 타입 컨텍스트에 필요, UUID 문자열)
        version: 버전 (기본값: "1.0.0")
        is_active: 활성화 상태 (기본값: True)
        metadata: 추가 메타데이터 (선택적)
        created_by: 생성자 ID (향후 인증 구현 시 사용, UUID 문자열)

    Returns:
        Dict containing created context data and operation metadata

    Example:
        result = await handle_create_context_hub(
            name="API 문서 v1.0",
            context_type="document",
            content={"text": "API 문서 내용...", "format": "markdown"},
            description="REST API 문서 첫 번째 버전",
            metadata={"tags": ["api", "documentation"], "priority": "high"}
        )

    Raises:
        HTTP errors are caught and returned in the response dict with success=False
    """
    start_time = time.time()

    # FastAPI 서버 URL 가져오기
    api_base_url = os.getenv("FASTAPI_BASE_URL", "http://localhost:8000")

    try:
        # 요청 데이터 구성
        request_data = {
            "name": name,
            "context_type": context_type,
            "content": content,
            "version": version,
            "is_active": is_active,
        }

        # 선택적 필드들 추가
        if description is not None:
            request_data["description"] = description
        if document_ids is not None:
            # 문자열 UUID를 UUID 객체로 변환하여 검증
            try:
                validated_doc_ids = [str(UUID(doc_id)) for doc_id in document_ids]
                request_data["document_ids"] = validated_doc_ids
            except ValueError as e:
                return {
                    "success": False,
                    "error": f"Invalid document_ids format: {str(e)}",
                    "response_time_ms": int((time.time() - start_time) * 1000),
                }
        if session_id is not None:
            request_data["session_id"] = session_id
        if user_id is not None:
            # 사용자 ID를 UUID 형식으로 검증
            try:
                request_data["user_id"] = str(UUID(user_id))
            except ValueError:
                return {
                    "success": False,
                    "error": f"Invalid user_id format: {user_id} (must be UUID)",
                    "response_time_ms": int((time.time() - start_time) * 1000),
                }
        if metadata is not None:
            request_data["metadata"] = metadata
        if created_by is not None:
            # 생성자 ID를 UUID 형식으로 검증
            try:
                request_data["created_by"] = str(UUID(created_by))
            except ValueError:
                return {
                    "success": False,
                    "error": f"Invalid created_by format: {created_by} (must be UUID)",
                    "response_time_ms": int((time.time() - start_time) * 1000),
                }

        # FastAPI 엔드포인트 호출
        async with httpx.AsyncClient(timeout=5.0) as client:
            response = await client.post(
                f"{api_base_url}/api/v1/contexts/",
                json=request_data,
                headers={"Content-Type": "application/json"},
            )
            response.raise_for_status()

            created_context = response.json()
            response_time_ms = int((time.time() - start_time) * 1000)

            return {
                "success": True,
                "context": created_context,
                "context_id": created_context.get("id"),
                "message": f"Context '{name}' created successfully",
                "response_time_ms": response_time_ms,
            }

    except httpx.TimeoutException:
        response_time_ms = int((time.time() - start_time) * 1000)
        return {
            "success": False,
            "error": "Request timed out (>5 seconds)",
            "response_time_ms": response_time_ms,
        }
    except httpx.HTTPStatusError as e:
        response_time_ms = int((time.time() - start_time) * 1000)
        error_detail = "Unknown error"
        try:
            error_response = e.response.json()
            error_detail = error_response.get("detail", str(e.response.text))
        except Exception:
            error_detail = e.response.text

        return {
            "success": False,
            "error": f"API error {e.response.status_code}: {error_detail}",
            "status_code": e.response.status_code,
            "response_time_ms": response_time_ms,
        }
    except Exception as e:
        response_time_ms = int((time.time() - start_time) * 1000)
        return {
            "success": False,
            "error": f"Unexpected error: {str(e)}",
            "response_time_ms": response_time_ms,
        }


async def handle_update_context_hub(
    context_id: str,
    current_version: str,
    name: str | None = None,
    description: str | None = None,
    context_type: str | None = None,
    content: str | dict[str, Any] | None = None,
    document_ids: list[str] | None = None,
    session_id: str | None = None,
    user_id: str | None = None,
    version: str | None = None,
    is_active: bool | None = None,
    metadata: dict[str, Any] | None = None,
    updated_by: str | None = None,
) -> dict[str, Any]:
    """
    MCP tool handler for updating existing contexts with optimistic locking.

    기존 컨텍스트를 낙관적 락을 사용하여 업데이트하는 MCP 도구입니다.
    FastAPI PUT /api/v1/contexts/{context_id} 엔드포인트를 호출하여 일관성을 보장하고
    동시성 제어를 제공합니다.

    Args:
        context_id: 수정할 컨텍스트 ID (UUID 문자열, 필수)
        current_version: 클라이언트가 알고 있는 현재 버전 (낙관적 락용, 필수)
        name: 새로운 컨텍스트 이름 (선택적)
        description: 새로운 설명 (선택적)
        context_type: 새로운 컨텍스트 타입 (선택적)
        content: 새로운 컨텐츠 (선택적)
        document_ids: 새로운 문서 ID 목록 (선택적)
        session_id: 새로운 세션 ID (선택적)
        user_id: 새로운 사용자 ID (선택적)
        version: 새로운 버전 번호 (지정하지 않으면 자동 증가)
        is_active: 새로운 활성화 상태 (선택적)
        metadata: 새로운 메타데이터 (선택적, 기존과 병합됨)
        updated_by: 수정자 ID (향후 인증 구현 시 사용)

    Returns:
        Dict containing updated context data and operation metadata

    Example:
        result = await handle_update_context_hub(
            context_id="123e4567-e89b-12d3-a456-426614174000",
            current_version="1.0.0",
            name="API 문서 v1.1",
            content={"text": "업데이트된 API 문서...", "format": "markdown"},
            metadata={"tags": ["api", "documentation", "updated"], "priority": "medium"}
        )

    Raises:
        HTTP errors are caught and returned in the response dict with success=False
        409 Conflict errors indicate version conflicts (another user modified the context)
    """
    start_time = time.time()

    # FastAPI 서버 URL 가져오기
    api_base_url = os.getenv("FASTAPI_BASE_URL", "http://localhost:8000")

    try:
        # context_id UUID 형식 검증
        try:
            context_uuid = str(UUID(context_id))
        except ValueError:
            return {
                "success": False,
                "error": f"Invalid context_id format: {context_id} (must be UUID)",
                "response_time_ms": int((time.time() - start_time) * 1000),
            }

        # 요청 데이터 구성 (낙관적 락을 위한 current_version 포함)
        request_data = {"current_version": current_version}

        # 선택적 필드들 추가 (None이 아닌 값만)
        if name is not None:
            request_data["name"] = name
        if description is not None:
            request_data["description"] = description
        if context_type is not None:
            request_data["context_type"] = context_type
        if content is not None:
            request_data["content"] = content
        if document_ids is not None:
            # 문서 ID 목록 검증
            try:
                validated_doc_ids = [str(UUID(doc_id)) for doc_id in document_ids]
                request_data["document_ids"] = validated_doc_ids
            except ValueError as e:
                return {
                    "success": False,
                    "error": f"Invalid document_ids format: {str(e)}",
                    "response_time_ms": int((time.time() - start_time) * 1000),
                }
        if session_id is not None:
            request_data["session_id"] = session_id
        if user_id is not None:
            # 사용자 ID UUID 검증
            try:
                request_data["user_id"] = str(UUID(user_id))
            except ValueError:
                return {
                    "success": False,
                    "error": f"Invalid user_id format: {user_id} (must be UUID)",
                    "response_time_ms": int((time.time() - start_time) * 1000),
                }
        if version is not None:
            request_data["version"] = version
        if is_active is not None:
            request_data["is_active"] = is_active
        if metadata is not None:
            request_data["metadata"] = metadata
        if updated_by is not None:
            # 수정자 ID UUID 검증
            try:
                request_data["updated_by"] = str(UUID(updated_by))
            except ValueError:
                return {
                    "success": False,
                    "error": f"Invalid updated_by format: {updated_by} (must be UUID)",
                    "response_time_ms": int((time.time() - start_time) * 1000),
                }

        # FastAPI 엔드포인트 호출
        async with httpx.AsyncClient(timeout=5.0) as client:
            response = await client.put(
                f"{api_base_url}/api/v1/contexts/{context_uuid}",
                json=request_data,
                headers={"Content-Type": "application/json"},
            )
            response.raise_for_status()

            updated_context = response.json()
            response_time_ms = int((time.time() - start_time) * 1000)

            return {
                "success": True,
                "context": updated_context,
                "context_id": updated_context.get("id"),
                "old_version": current_version,
                "new_version": updated_context.get("version"),
                "message": f"Context updated successfully from version {current_version} to {updated_context.get('version')}",
                "response_time_ms": response_time_ms,
            }

    except httpx.TimeoutException:
        response_time_ms = int((time.time() - start_time) * 1000)
        return {
            "success": False,
            "error": "Request timed out (>5 seconds)",
            "response_time_ms": response_time_ms,
        }
    except httpx.HTTPStatusError as e:
        response_time_ms = int((time.time() - start_time) * 1000)
        error_detail = "Unknown error"

        # 특별한 409 Conflict 처리 (버전 충돌)
        if e.response.status_code == 409:
            try:
                error_response = e.response.json()
                error_detail = error_response.get("detail", "Version conflict detected")

                # HTTP 헤더에서 실제 버전 정보 추출
                actual_version = e.response.headers.get("X-Resource-Version", "unknown")
                last_modified = e.response.headers.get("X-Last-Modified", "unknown")

                return {
                    "success": False,
                    "error": error_detail,
                    "error_type": "CONCURRENCY_CONFLICT",
                    "status_code": 409,
                    "expected_version": current_version,
                    "actual_version": actual_version,
                    "last_modified": last_modified,
                    "response_time_ms": response_time_ms,
                    "resolution_hint": "Fetch the latest version of the context and retry with the current version",
                }
            except Exception:
                pass

        # 일반적인 HTTP 오류 처리
        try:
            error_response = e.response.json()
            error_detail = error_response.get("detail", str(e.response.text))
        except Exception:
            error_detail = e.response.text

        return {
            "success": False,
            "error": f"API error {e.response.status_code}: {error_detail}",
            "status_code": e.response.status_code,
            "response_time_ms": response_time_ms,
        }
    except Exception as e:
        response_time_ms = int((time.time() - start_time) * 1000)
        return {
            "success": False,
            "error": f"Unexpected error: {str(e)}",
            "response_time_ms": response_time_ms,
        }
