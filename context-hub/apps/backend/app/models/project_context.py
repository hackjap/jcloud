"""
Pydantic models for Project-Context relationships.

Defines the data validation schemas for the project-context mapping.
"""

import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class ProjectContextBase(BaseModel):
    """Base Pydantic model for project-context mapping."""

    project_id: uuid.UUID = Field(..., description="Project ID")
    context_id: uuid.UUID = Field(..., description="Context ID")


class ProjectContextCreate(ProjectContextBase):
    """Pydantic model for creating a new project-context link."""

    pass


class ProjectContext(ProjectContextBase):
    """Pydantic model for a complete project-context link."""

    model_config = ConfigDict(from_attributes=True)

    created_at: datetime = Field(
        ..., description="Timestamp of when the link was created"
    )
