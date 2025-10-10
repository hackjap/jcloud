"""
Pydantic models for Workspace mapping operations.

Defines the data validation schemas for workspace-project and workspace-context mappings.
"""

import uuid
from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field


class WorkspaceProjectBase(BaseModel):
    """Base Pydantic model for workspace-project mapping."""

    workspace_id: uuid.UUID = Field(..., description="Workspace ID")
    project_id: uuid.UUID = Field(..., description="Project ID")


class WorkspaceProjectCreate(WorkspaceProjectBase):
    """Pydantic model for creating a new workspace-project mapping."""

    pass


class WorkspaceProject(WorkspaceProjectBase):
    """Pydantic model for a complete workspace-project mapping."""

    model_config = ConfigDict(from_attributes=True)

    created_at: datetime = Field(..., description="Creation timestamp")


class WorkspaceContextBase(BaseModel):
    """Base Pydantic model for workspace-context mapping."""

    workspace_id: uuid.UUID = Field(..., description="Workspace ID")
    context_id: uuid.UUID = Field(..., description="Context ID")


class WorkspaceContextCreate(WorkspaceContextBase):
    """Pydantic model for creating a new workspace-context mapping."""

    pass


class WorkspaceContext(WorkspaceContextBase):
    """Pydantic model for a complete workspace-context mapping."""

    model_config = ConfigDict(from_attributes=True)

    created_at: datetime = Field(..., description="Creation timestamp")


class WorkspaceProjectsList(BaseModel):
    """Model for workspace projects list response."""

    workspace_id: uuid.UUID = Field(..., description="Workspace ID")
    projects: list[dict[str, Any]] = Field(
        ..., description="List of projects in workspace"
    )
    total: int = Field(..., description="Total number of projects")


class WorkspaceContextsList(BaseModel):
    """Model for workspace contexts list response."""

    workspace_id: uuid.UUID = Field(..., description="Workspace ID")
    contexts: list[dict[str, Any]] = Field(
        ..., description="List of contexts in workspace"
    )
    total: int = Field(..., description="Total number of contexts")


class BulkWorkspaceMapping(BaseModel):
    """Model for bulk mapping operations.

    Note: Path parameter provides `workspace_id`, so request body only requires `item_ids`.
    """

    item_ids: list[uuid.UUID] = Field(
        default_factory=list, description="List of item IDs to map"
    )
