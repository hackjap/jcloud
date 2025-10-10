"""
SQLAlchemy ORM model for the 'projects' table.
"""

import uuid

from sqlalchemy import ARRAY, JSON, Column, DateTime, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.core.database import Base

from .project import ProjectStatusEnum


class ProjectDB(Base):
    """SQLAlchemy model for the 'projects' table."""

    __tablename__ = "projects"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(50), nullable=False)
    description = Column(String, nullable=True)
    status = Column(String(50), default=ProjectStatusEnum.ACTIVE.value)
    tags = Column(ARRAY(String), default=[])
    project_metadata = Column("metadata", JSON, default={})
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    # Relationship with contexts through ProjectContext mapping table
    contexts = relationship(
        "ContextDB",
        secondary="project_contexts",
        back_populates="projects",
        lazy="select",
    )

    # Relationship with workspaces through WorkspaceProject mapping table
    workspaces = relationship(
        "WorkspaceDB",
        secondary="workspace_projects",
        back_populates="projects",
        lazy="select",
    )

    def __str__(self):
        """String representation of Project."""
        return f"<Project(id={self.id}, name='{self.name}', status='{self.status}')>"

    def __repr__(self):
        """Detailed representation of Project."""
        return (
            f"ProjectDB(id={self.id!r}, name={self.name!r}, "
            f"description={self.description!r}, status={self.status!r})"
        )
