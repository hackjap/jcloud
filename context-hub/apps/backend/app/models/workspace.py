"""
Pydantic models for Workspace management in Context Hub.

Defines the data validation schemas for workspaces using Pydantic.
"""

import enum
import uuid
from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field, field_validator


class WorkspaceStatusEnum(str, enum.Enum):
    """Enum for workspace status."""

    ACTIVE = "active"
    ARCHIVED = "archived"
    SUSPENDED = "suspended"


class WorkspaceBase(BaseModel):
    """Base Pydantic model for workspace data."""

    name: str = Field(..., min_length=1, max_length=100, description="Workspace name")
    description: str | None = Field(None, description="Workspace description")
    status: WorkspaceStatusEnum = Field(
        default=WorkspaceStatusEnum.ACTIVE, description="Workspace status"
    )
    metadata: dict[str, Any] = Field(
        default_factory=dict,
        alias="workspace_metadata",
        description="Additional workspace metadata",
    )


class WorkspaceCreate(WorkspaceBase):
    """Pydantic model for creating a new workspace."""

    pass


class WorkspaceUpdate(BaseModel):
    """Pydantic model for updating an existing workspace."""

    name: str | None = Field(None, min_length=1, max_length=100)
    description: str | None = None
    status: WorkspaceStatusEnum | None = None
    metadata: dict[str, Any] | None = Field(None, alias="workspace_metadata")

    @field_validator("status", mode="before")
    @classmethod
    def normalize_status(cls, v):
        """Allow common aliases and string inputs for status.

        Maps 'inactive' -> 'archived' to keep compatibility with tests/clients
        while preserving DB CHECK constraint ('active','archived','suspended').
        """
        if v is None:
            return v
        if isinstance(v, WorkspaceStatusEnum):
            return v
        if isinstance(v, str):
            s = v.strip().lower()
            if s == "inactive":
                return WorkspaceStatusEnum.ARCHIVED
            if s in {"active", "archived", "suspended"}:
                return WorkspaceStatusEnum(s)
        return v


class Workspace(WorkspaceBase):
    """Pydantic model for a complete workspace, including DB fields."""

    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

    id: uuid.UUID = Field(..., description="Workspace ID")
    is_deleted: bool = Field(default=False, description="Soft delete flag")
    created_at: datetime = Field(..., description="Creation timestamp")
    updated_at: datetime = Field(..., description="Last update timestamp")
