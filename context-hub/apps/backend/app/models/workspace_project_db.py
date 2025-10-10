"""
SQLAlchemy ORM model for the 'workspace_projects' mapping table.
"""

from sqlalchemy import Column, DateTime, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.sql import func

from app.core.database import Base


class WorkspaceProjectDB(Base):
    """SQLAlchemy model for the 'workspace_projects' mapping table."""

    __tablename__ = "workspace_projects"

    workspace_id = Column(
        UUID(as_uuid=True),
        ForeignKey("workspaces.id", ondelete="CASCADE"),
        primary_key=True,
    )
    project_id = Column(
        UUID(as_uuid=True),
        ForeignKey("projects.id", ondelete="CASCADE"),
        primary_key=True,
    )
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    def __str__(self):
        """String representation of WorkspaceProject mapping."""
        return f"<WorkspaceProject(workspace_id={self.workspace_id}, project_id={self.project_id})>"

    def __repr__(self):
        """Detailed representation of WorkspaceProject mapping."""
        return (
            f"WorkspaceProjectDB(workspace_id={self.workspace_id!r}, "
            f"project_id={self.project_id!r})"
        )
