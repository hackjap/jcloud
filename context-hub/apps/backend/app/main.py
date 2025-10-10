"""
Context Hub Backend API

Main FastAPI application entry point for the Context Hub backend.
Provides APIs for document management, context operations, and Q&A functionality.
Includes MCP (Model Context Protocol) tool integration.
"""

from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from uvicorn.middleware.proxy_headers import ProxyHeadersMiddleware

from app.api.v1.changelog.router import router as changelog_router

# Import routers
from app.api.v1.contexts.router import router as contexts_router
from app.api.v1.document_conversion.router import router as document_conversion_router
from app.api.v1.projects.router import router as projects_router
from app.api.v1.rules.router import router as rules_router
from app.api.v1.search.router import router as search_router
from app.api.v1.status.router import router as status_router
from app.api.v1.tags.router import router as tags_router
from app.api.v1.workspaces.router import router as workspaces_router
from app.core.config import settings
from app.core.exceptions import ContextHubException
from app.mcp.tools import handle_search_context_hub

app = FastAPI(
    title="Context Hub API",
    description="Intelligent Knowledge Base API for document management and AI-powered Q&A",
    version="0.1.0",
    docs_url="/docs",
    redoc_url="/redoc",
    # Disable automatic trailing-slash redirects so both forms can be explicitly handled
    redirect_slashes=False,
)

# Trust X-Forwarded-* headers from ingress/proxy to preserve https scheme
app.add_middleware(ProxyHeadersMiddleware, trusted_hosts=["*"])


@app.exception_handler(ContextHubException)
async def custom_exception_handler(request, exc: ContextHubException):
    return JSONResponse(
        status_code=exc.status_code,
        content={"detail": exc.message, "details": exc.details},
    )


# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Health check endpoint
@app.get("/health")
async def health_check():
    """Health check endpoint to verify the API is running."""
    return {"status": "healthy", "message": "Context Hub API is running"}


# SSE 제거 요청에 따라 라이브 트래픽 미들웨어 비활성화


# SSE 제거


# MCP endpoint for get-context tool (single lookup by ID)
@app.post("/mcp/get-context")
async def mcp_get_context_endpoint(
    context_id: str | None = None,
):
    """
    MCP endpoint for get-context tool.

    Provides external MCP integration for single context retrieval by ID.
    """
    try:
        result = await handle_search_context_hub(
            context_id=context_id,
        )

        if not result.get("success", False):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"MCP search failed: {result.get('error', 'Unknown error')}",
            )

        return result

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Internal server error: {str(e)}",
        )


# Include routers
app.include_router(contexts_router, prefix="/api/v1/contexts", tags=["contexts"])
app.include_router(rules_router, prefix="/api/v1", tags=["rules"])
app.include_router(projects_router, prefix="/api/v1/projects", tags=["projects"])
app.include_router(search_router, prefix="/api/v1/search", tags=["search"])
app.include_router(tags_router, prefix="/api/v1/tags", tags=["tags"])
app.include_router(
    document_conversion_router,
    prefix="/api/v1/document-conversion",
    tags=["document-conversion"],
)
app.include_router(changelog_router, prefix="/api/v1/changelog", tags=["changelog"])
app.include_router(workspaces_router, prefix="/api/v1/workspaces", tags=["workspaces"])
app.include_router(status_router, prefix="/api/v1/status", tags=["status"])

# MCP server integration removed - using standalone MCP server instead

if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=settings.SERVER_PORT,
        reload=True,
        log_level="info",
    )
