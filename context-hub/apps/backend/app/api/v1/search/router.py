"""
API router for search functionality.

Provides fuzzy search endpoints for finding contexts and documents.
"""

import logging

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.search import (
    SearchRequest,
    SearchResponse,
    VectorAggregatedSearchRequest,
    VectorSearchRequest,
)
from app.services.rag.llamaindex_service import rag_service
from app.services.search_service import search_service

logger = logging.getLogger(__name__)
router = APIRouter()


@router.post("", response_model=SearchResponse)
async def search_endpoint(
    search_request: SearchRequest, db: Session = Depends(get_db)
) -> SearchResponse:
    """
    Perform fuzzy search across contexts and documents.

    Searches through context names, descriptions, and content using fuzzy matching.
    Returns results sorted by relevance score with highlighted matches.

    Args:
        search_request: Search parameters including query and filters
        db: Database session

    Returns:
        SearchResponse with results, metadata, and performance metrics
    """
    try:
        # Validate query
        if not search_request.query or not search_request.query.strip():
            return SearchResponse(
                results=[],
                total_count=0,
                query=search_request.query,
                response_time_ms=0.0,
                success=True,
                error_message="Empty query provided",
            )

        # Perform fuzzy search
        response = await search_service.fuzzy_search(
            db=db,
            query=search_request.query.strip(),
            limit=search_request.limit,
            context_type=search_request.context_type,
            is_active=search_request.is_active,
            workspace_id=search_request.workspace_id,
        )

        # Validate response time (should be under 1 second)
        if response.response_time_ms > 1000:
            raise HTTPException(
                status_code=status.HTTP_408_REQUEST_TIMEOUT,
                detail=f"Search took too long: {response.response_time_ms:.2f}ms",
            )

        return response

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Search failed: {str(e)}",
        )


@router.post("/vector", response_model=dict)
async def vector_search_endpoint(search_request: VectorSearchRequest) -> dict:
    """
    Perform vector-based search using LlamaIndex.

    Uses embeddings and similarity search to find semantically similar contexts.
    Workspace filtering is required, project filtering is optional.

    Args:
        search_request: Vector search parameters with required workspace and optional project

    Returns:
        Dictionary with search results and metadata
    """
    try:
        # Validate query
        if not search_request.query or not search_request.query.strip():
            return {
                "results": [],
                "query": search_request.query,
                "total_count": 0,
                "response_time_ms": 0.0,
                "success": True,
                "error_message": "Empty query provided",
            }

        # Perform vector search with filters (workspace is required, project is optional)
        results = await rag_service.search_with_filters(
            query=search_request.query.strip(),
            workspace=search_request.workspace,  # Required field
            project=search_request.project,  # Optional field (can be None)
            limit=search_request.limit,
            per_item_format=search_request.per_item_format,
        )

        return {
            "results": results,
            "query": search_request.query,
            "total_count": len(results),
            "response_time_ms": 0.0,  # Will be calculated by the service
            "success": True,
            "search_type": "vector_similarity",
            "per_item_format": search_request.per_item_format,
        }

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Vector search failed: {str(e)}",
        )


@router.get("/vector", response_model=dict)
async def vector_search_get_endpoint(
    q: str = Query(..., description="Search query", min_length=1, max_length=500),
    workspace: str = Query(..., description="Workspace name (required)"),
    limit: int = Query(20, description="Maximum number of results", ge=1, le=100),
    project: str | None = Query(None, description="Filter by project name (optional)"),
    per_item_format: bool = Query(
        True,
        description="If true, apply formatting per result item; if false, return raw snippets.",
    ),
) -> dict:
    """
    Perform vector-based search using GET method.

    Alternative endpoint for vector search using query parameters.
    Uses LlamaIndex for semantic similarity search.

    Args:
        q: Search query string
        workspace: Workspace name (required for filtering)
        limit: Maximum number of results to return
        project: Filter by project name (optional)

    Returns:
        Dictionary with search results and metadata
    """
    try:
        # Validate query
        if not q or not q.strip():
            return {
                "results": [],
                "query": q,
                "total_count": 0,
                "response_time_ms": 0.0,
                "success": True,
                "error_message": "Empty query provided",
            }

        # Perform vector search with filters
        results = await rag_service.search_with_filters(
            query=q.strip(),
            workspace=workspace,
            project=project,
            limit=limit,
            per_item_format=per_item_format,
        )

        return {
            "results": results,
            "query": q,
            "total_count": len(results),
            "response_time_ms": 0.0,  # Will be calculated by the service
            "success": True,
            "search_type": "vector_similarity",
            "per_item_format": per_item_format,
        }

    except Exception as e:
        logger.error(f"Vector search failed: {str(e)}")
        return {
            "results": [],
            "query": q,
            "total_count": 0,
            "response_time_ms": 0.0,
            "success": False,
            "error_message": str(e),
        }


@router.post("/vector/aggregated", response_model=dict)
async def vector_search_aggregated_endpoint(
    search_request: VectorAggregatedSearchRequest,
) -> dict:
    """
    Perform vector-based search and return aggregated, single-block formatted content.

    - Retrieves raw snippets (per_item_format=False)
    - Aggregates by context with top N snippets and MCP guidance
    """
    import time

    start_time = time.time()
    try:
        if not search_request.query or not search_request.query.strip():
            return {
                "aggregated_content": "검색 결과가 없습니다.",
                "results": [],
                "query": search_request.query,
                "total_count": 0,
                "response_time_ms": 0.0,
                "success": True,
                "error_message": "Empty query provided",
                "search_type": "vector_aggregated",
            }

        # 1) Raw results (no per-item formatting)
        raw_results = await rag_service.search_with_filters(
            query=search_request.query.strip(),
            workspace=search_request.workspace,
            project=search_request.project,
            limit=search_request.limit,
            per_item_format=False,
        )

        # 2) Aggregate into single markdown block
        aggregated = rag_service.aggregate_format_results(
            raw_results,
            query=search_request.query.strip(),
            workspace=search_request.workspace,
            project=search_request.project,
            max_snippets_per_context=search_request.max_snippets_per_context,
        )

        return {
            "aggregated_content": aggregated,
            "results": raw_results,
            "query": search_request.query,
            "total_count": len(raw_results),
            "response_time_ms": int((time.time() - start_time) * 1000),
            "success": True,
            "search_type": "vector_aggregated",
            "metadata": {
                "workspace": search_request.workspace,
                "project": search_request.project,
                "limit": search_request.limit,
                "max_snippets_per_context": search_request.max_snippets_per_context,
            },
        }

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Vector aggregated search failed: {str(e)}",
        )

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Vector search failed: {str(e)}",
        )


@router.get("", response_model=SearchResponse)
async def search_get_endpoint(
    q: str = Query(..., description="Search query", min_length=1, max_length=500),
    limit: int = Query(20, description="Maximum number of results", ge=1, le=100),
    context_type: str | None = Query(None, description="Filter by context type"),
    is_active: bool | None = Query(None, description="Filter by active status"),
    workspace_id: str | None = Query(None, description="Filter by workspace ID"),
    db: Session = Depends(get_db),
) -> SearchResponse:
    """
    Perform fuzzy search using GET method.

    Alternative endpoint for search using query parameters instead of POST body.
    Useful for simple search requests and browser compatibility.

    Args:
        q: Search query string
        limit: Maximum number of results to return
        context_type: Filter by context type
        is_active: Filter by active status
        db: Database session

    Returns:
        SearchResponse with results and metadata
    """
    try:
        # Validate query
        if not q or not q.strip():
            return SearchResponse(
                results=[],
                total_count=0,
                query=q,
                response_time_ms=0.0,
                success=True,
                error_message="Empty query provided",
            )

        # Perform fuzzy search
        response = await search_service.fuzzy_search(
            db=db,
            query=q.strip(),
            limit=limit,
            context_type=context_type,
            is_active=is_active,
            workspace_id=workspace_id,
        )

        # Validate response time
        if response.response_time_ms > 1000:
            raise HTTPException(
                status_code=status.HTTP_408_REQUEST_TIMEOUT,
                detail=f"Search took too long: {response.response_time_ms:.2f}ms",
            )

        return response

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Search failed: {str(e)}",
        )
