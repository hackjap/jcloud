"""
Models package for Context Hub.

Exports all Pydantic models for the application.
"""

from .audit import (
    AuditLog,
    AuditLogBase,
    AuditLogCreate,
    AuditLogList,
    AuditLogSearch,
    AuditLogSummary,
)
from .context import (
    Context,
    ContextBase,
    ContextCreate,
    ContextList,
    ContextSearch,
    ContextSnapshot,
    ContextUpdate,
    MCPContextRequest,
    MCPContextResponse,
)
from .context_db import ContextDB
from .document import (
    Document,
    DocumentBase,
    DocumentCreate,
    DocumentList,
    DocumentSearch,
    DocumentUpdate,
)
from .project import (
    Project,
    ProjectBase,
    ProjectCreate,
    ProjectUpdate,
)
from .project_context import (
    ProjectContext,
    ProjectContextBase,
    ProjectContextCreate,
)
from .project_context_db import ProjectContextDB
from .project_db import ProjectDB
from .workspace import (
    Workspace,
    WorkspaceBase,
    WorkspaceCreate,
    WorkspaceUpdate,
)
from .workspace_context_db import WorkspaceContextDB

# Import DB models to ensure SQLAlchemy table registration
from .workspace_db import WorkspaceDB
from .workspace_project_db import WorkspaceProjectDB

__all__ = [
    # Document models
    "Document",
    "DocumentCreate",
    "DocumentUpdate",
    "DocumentList",
    "DocumentSearch",
    "DocumentBase",
    # Context models
    "Context",
    "ContextCreate",
    "ContextUpdate",
    "ContextList",
    "ContextSearch",
    "ContextSnapshot",
    "MCPContextRequest",
    "MCPContextResponse",
    "ContextBase",
    # Project models
    "Project",
    "ProjectBase",
    "ProjectCreate",
    "ProjectUpdate",
    "ProjectContext",
    "ProjectContextBase",
    "ProjectContextCreate",
    # Audit models
    "AuditLog",
    "AuditLogCreate",
    "AuditLogList",
    "AuditLogSearch",
    "AuditLogSummary",
    "AuditLogBase",
    # Workspace models
    "Workspace",
    "WorkspaceBase",
    "WorkspaceCreate",
    "WorkspaceUpdate",
    # DB models (for SQLAlchemy table registration)
    "WorkspaceDB",
    "WorkspaceProjectDB",
    "WorkspaceContextDB",
    "ProjectDB",
    "ContextDB",
    "ProjectContextDB",
]
