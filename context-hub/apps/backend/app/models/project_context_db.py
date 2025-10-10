"""
SQLAlchemy ORM model for the 'project_contexts' mapping table.
"""

from sqlalchemy import Column, DateTime, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.sql import func

from app.core.database import Base


class ProjectContextDB(Base):
    """SQLAlchemy model for project_contexts mapping table."""

    __tablename__ = "project_contexts"

    project_id = Column(
        UUID(as_uuid=True),
        ForeignKey("projects.id", ondelete="CASCADE"),
        primary_key=True,
    )
    context_id = Column(
        UUID(as_uuid=True),
        ForeignKey("contexts.id", ondelete="CASCADE"),
        primary_key=True,
    )
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    def __str__(self):
        """String representation of ProjectContext mapping."""
        return f"<ProjectContext(project_id={self.project_id}, context_id={self.context_id})>"

    def __repr__(self):
        """Detailed representation of ProjectContext mapping."""
        return (
            f"ProjectContextDB(project_id={self.project_id!r}, "
            f"context_id={self.context_id!r}, created_at={self.created_at!r})"
        )
