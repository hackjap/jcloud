"""
Pydantic models for Project management in Context Hub.

Defines the data validation schemas for projects using Pydantic.
"""

import enum
import uuid
from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field


class ProjectStatusEnum(str, enum.Enum):
    """Enum for project status."""

    ACTIVE = "active"
    ARCHIVED = "archived"
    COMPLETED = "completed"
    ON_HOLD = "on_hold"


class ProjectBase(BaseModel):
    """Base Pydantic model for project data."""

    name: str = Field(..., min_length=1, max_length=50, description="Project name")
    description: str | None = Field(None, description="Project description")
    status: ProjectStatusEnum = Field(
        default=ProjectStatusEnum.ACTIVE, description="Project status"
    )
    tags: list[str] = Field(
        default_factory=list, description="Tags associated with the project"
    )
    metadata: dict[str, Any] = Field(
        default_factory=dict,
        alias="project_metadata",
        description="Additional project metadata",
    )


class ProjectCreate(ProjectBase):
    """Pydantic model for creating a new project."""

    workspace_id: uuid.UUID | None = Field(
        None, description="Workspace ID for workspace-scoped projects"
    )


class ProjectUpdate(BaseModel):
    """Pydantic model for updating an existing project."""

    name: str | None = Field(None, min_length=1, max_length=50)
    description: str | None = None
    status: ProjectStatusEnum | None = None
    tags: list[str] | None = None
    metadata: dict[str, Any] | None = Field(None, alias="project_metadata")


class Project(ProjectBase):
    """Pydantic model for a complete project, including DB fields."""

    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

    id: uuid.UUID = Field(..., description="Project ID")
    created_at: datetime = Field(..., description="Creation timestamp")
    updated_at: datetime = Field(..., description="Last update timestamp")
