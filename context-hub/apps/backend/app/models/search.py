"""
Search models for fuzzy search functionality.

Provides Pydantic models for search requests and responses.
"""

from datetime import datetime

from pydantic import BaseModel, Field


class SearchRequest(BaseModel):
    """Search request model."""

    query: str = Field(
        ..., description="Search query string", min_length=1, max_length=500
    )
    limit: int = Field(
        20, description="Maximum number of results to return", ge=1, le=100
    )
    context_type: str | None = Field(None, description="Filter by context type")
    is_active: bool | None = Field(None, description="Filter by active status")
    workspace_id: str | None = Field(None, description="Filter by workspace ID")


class VectorSearchRequest(BaseModel):
    """Vector search request model for LlamaIndex-based searches."""

    query: str = Field(
        ..., description="Search query string", min_length=1, max_length=500
    )
    workspace: str = Field(..., description="Workspace name (required)")
    limit: int = Field(
        20, description="Maximum number of results to return", ge=1, le=100
    )
    project: str | None = Field(None, description="Project name (optional)")
    per_item_format: bool = Field(
        True,
        description="If true, apply formatting per result item; if false, return raw snippets.",
    )


class VectorAggregatedSearchRequest(BaseModel):
    """Request model for aggregated vector search output."""

    query: str = Field(
        ..., description="Search query string", min_length=1, max_length=500
    )
    workspace: str = Field(..., description="Workspace name (required)")
    limit: int = Field(
        20, description="Maximum number of results to return", ge=1, le=100
    )
    project: str | None = Field(None, description="Project name (optional)")
    max_snippets_per_context: int = Field(
        2, description="Top snippets per context in aggregated output", ge=1, le=10
    )


class SearchHighlight(BaseModel):
    """Search result highlight information."""

    field: str = Field(..., description="Field name where highlight was found")
    snippet: str = Field(..., description="Highlighted text snippet")
    start_pos: int = Field(..., description="Start position of highlight")
    end_pos: int = Field(..., description="End position of highlight")


class SearchResult(BaseModel):
    """Individual search result."""

    id: str = Field(..., description="Document/context ID")
    title: str = Field(..., description="Document/context title")
    description: str | None = Field(None, description="Document/context description")
    content_type: str = Field(..., description="Type of content (markdown, text, etc.)")
    section: str | None = Field(None, description="Section where match was found")
    highlights: list[SearchHighlight] = Field(
        default_factory=list, description="Highlighted matches"
    )
    relevance_score: float = Field(
        ..., description="Relevance score (0.0 to 1.0)", ge=0.0, le=1.0
    )
    context_type: str | None = Field(None, description="Context type if applicable")
    version: str = Field(default="1.0.0", description="Context version")
    metadata: dict = Field(
        default_factory=dict, description="Complete context metadata including tags"
    )
    token_count: int = Field(default=0, description="Number of tokens in content")
    created_at: datetime | None = Field(None, description="Creation timestamp")
    updated_at: datetime | None = Field(None, description="Last update timestamp")
    embedding_status: str | None = Field(
        default=None,
        description="Embedding status if result is a context (processing|success|failed)",
    )
    embedding_error: str | None = Field(
        default=None, description="Last embedding error if any"
    )


class SearchResponse(BaseModel):
    """Search response model."""

    results: list[SearchResult] = Field(..., description="Search results")
    total_count: int = Field(..., description="Total number of matching results")
    query: str = Field(..., description="Original search query")
    response_time_ms: float = Field(..., description="Response time in milliseconds")
    success: bool = Field(True, description="Search operation success status")
    error_message: str | None = Field(
        None, description="Error message if search failed"
    )
