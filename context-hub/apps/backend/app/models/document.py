"""
Document model for Context Hub.

Defines the Pydantic models for document-related data structures.
"""

from datetime import datetime
from typing import Any
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class DocumentBase(BaseModel):
    """Base document model with common fields."""

    title: str = Field(..., min_length=1, max_length=255, description="Document title")
    content: str | None = Field(None, description="Document content")
    file_path: str | None = Field(
        None, max_length=500, description="File path in storage"
    )
    file_type: str = Field(..., description="File type (markdown, pdf, html)")
    file_size: int | None = Field(None, ge=0, description="File size in bytes")
    version: str = Field(default="1.0.0", description="Document version")
    tags: list[str] = Field(default_factory=list, description="Document tags")
    team: str | None = Field(None, max_length=100, description="Team name")
    status: str = Field(default="active", description="Document status")
    metadata: dict[str, Any] = Field(
        default_factory=dict, description="Additional metadata"
    )


class DocumentCreate(DocumentBase):
    """Model for creating a new document."""

    created_by: UUID | None = Field(
        None, description="User ID who created the document"
    )


class DocumentUpdate(BaseModel):
    """Model for updating an existing document."""

    title: str | None = Field(None, min_length=1, max_length=255)
    content: str | None = None
    file_path: str | None = Field(None, max_length=500)
    file_type: str | None = None
    file_size: int | None = Field(None, ge=0)
    version: str | None = None
    tags: list[str] | None = None
    team: str | None = Field(None, max_length=100)
    status: str | None = None
    metadata: dict[str, Any] | None = None
    updated_by: UUID | None = None


class Document(DocumentBase):
    """Complete document model with all fields."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID = Field(..., description="Document ID")
    created_at: datetime = Field(..., description="Creation timestamp")
    updated_at: datetime = Field(..., description="Last update timestamp")
    created_by: UUID | None = Field(
        None, description="User ID who created the document"
    )
    updated_by: UUID | None = Field(
        None, description="User ID who last updated the document"
    )


class DocumentList(BaseModel):
    """Model for document list response."""

    documents: list[Document] = Field(..., description="List of documents")
    total: int = Field(..., description="Total number of documents")
    page: int = Field(..., description="Current page number")
    size: int = Field(..., description="Page size")
    has_next: bool = Field(..., description="Whether there are more pages")


class DocumentSearch(BaseModel):
    """Model for document search parameters."""

    query: str | None = Field(None, description="Search query")
    tags: list[str] | None = Field(None, description="Filter by tags")
    team: str | None = Field(None, description="Filter by team")
    status: str | None = Field(None, description="Filter by status")
    file_type: str | None = Field(None, description="Filter by file type")
    page: int = Field(default=1, ge=1, description="Page number")
    size: int = Field(default=20, ge=1, le=100, description="Page size")
