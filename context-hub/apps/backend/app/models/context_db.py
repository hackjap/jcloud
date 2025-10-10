"""
SQLAlchemy database models for Context Hub.

Defines the database table structure for contexts using SQLAlchemy ORM.
"""

import enum
import uuid

from sqlalchemy import ARRAY, JSON, Boolean, Column, DateTime, Integer, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.core.database import Base


class ContextTypeEnum(str, enum.Enum):
    """Enum for context types."""

    DOCUMENT = "document"
    SESSION = "session"
    USER = "user"


class ContextDB(Base):
    """SQLAlchemy model for contexts table."""

    __tablename__ = "contexts"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(255), nullable=False)
    description = Column(String, nullable=True)
    context_type = Column(String(50), nullable=False)  # Use String instead of Enum
    content = Column(JSON, nullable=False)
    document_ids = Column(ARRAY(UUID(as_uuid=True)), default=[])
    session_id = Column(String(255), nullable=True)
    user_id = Column(UUID(as_uuid=True), nullable=True)
    version = Column(String(50), default="1.0.0")
    is_active = Column(Boolean, default=True)
    context_metadata = Column("metadata", JSON, default={})
    token_count = Column(Integer, nullable=True, default=0)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )
    created_by = Column(UUID(as_uuid=True), nullable=True)
    updated_by = Column(UUID(as_uuid=True), nullable=True)

    # Embedding lifecycle tracking
    embedding_status = Column(String(20), nullable=False, default="processing")
    embedding_error = Column(String, nullable=True)
    last_embedded_at = Column(DateTime(timezone=True), nullable=True)
    embedding_attempts = Column(Integer, nullable=False, default=0)

    # Relationship with projects through ProjectContext mapping table
    projects = relationship(
        "ProjectDB",
        secondary="project_contexts",
        back_populates="contexts",
        lazy="select",
    )

    # Relationship with workspaces through WorkspaceContext mapping table
    workspaces = relationship(
        "WorkspaceDB",
        secondary="workspace_contexts",
        back_populates="contexts",
        lazy="select",
    )
