"""
SQLAlchemy ORM model for the 'workspaces' table.
"""

import uuid

from sqlalchemy import JSON, Boolean, Column, DateTime, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.core.database import Base

from .workspace import WorkspaceStatusEnum


class WorkspaceDB(Base):
    """SQLAlchemy model for the 'workspaces' table."""

    __tablename__ = "workspaces"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(100), nullable=False, unique=True)
    description = Column(String, nullable=True)
    status = Column(String(20), default=WorkspaceStatusEnum.ACTIVE.value)
    workspace_metadata = Column("metadata", JSON, default={})
    is_deleted = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    # Relationships through mapping tables
    projects = relationship(
        "ProjectDB",
        secondary="workspace_projects",
        back_populates="workspaces",
        lazy="select",
    )

    contexts = relationship(
        "ContextDB",
        secondary="workspace_contexts",
        back_populates="workspaces",
        lazy="select",
    )

    def __str__(self):
        """String representation of Workspace."""
        return f"<Workspace(id={self.id}, name='{self.name}', status='{self.status}')>"

    def __repr__(self):
        """Detailed representation of Workspace."""
        return (
            f"WorkspaceDB(id={self.id!r}, name={self.name!r}, "
            f"description={self.description!r}, status={self.status!r})"
        )
