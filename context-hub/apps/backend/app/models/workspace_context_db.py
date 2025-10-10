"""
SQLAlchemy ORM model for the 'workspace_contexts' mapping table.
"""

from sqlalchemy import Column, DateTime, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.sql import func

from app.core.database import Base


class WorkspaceContextDB(Base):
    """SQLAlchemy model for the 'workspace_contexts' mapping table."""

    __tablename__ = "workspace_contexts"

    workspace_id = Column(
        UUID(as_uuid=True),
        ForeignKey("workspaces.id", ondelete="CASCADE"),
        primary_key=True,
    )
    context_id = Column(
        UUID(as_uuid=True),
        ForeignKey("contexts.id", ondelete="CASCADE"),
        primary_key=True,
    )
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    def __str__(self):
        """String representation of WorkspaceContext mapping."""
        return f"<WorkspaceContext(workspace_id={self.workspace_id}, context_id={self.context_id})>"

    def __repr__(self):
        """Detailed representation of WorkspaceContext mapping."""
        return (
            f"WorkspaceContextDB(workspace_id={self.workspace_id!r}, "
            f"context_id={self.context_id!r})"
        )
