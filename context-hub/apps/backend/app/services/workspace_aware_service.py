"""
Workspace-aware service layer for Context Hub.

Provides workspace-scoped operations for projects and contexts while maintaining
backward compatibility with the existing service layer.
"""

import uuid
from typing import Any

from sqlalchemy.orm import Session

from app.core.exceptions import NotFoundError, ValidationError
from app.crud.context import context_crud
from app.crud.workspace_mapping import workspace_mapping
from app.models.context import Context
from app.models.project import Project
from app.services.context_service import context_service
from app.services.project_service import project_service


class WorkspaceAwareProjectService:
    """Workspace-aware wrapper for project operations."""

    def __init__(self):
        self.base_service = project_service
        self.mapping_crud = workspace_mapping

    def get_projects_in_workspace(
        self,
        db: Session,
        workspace_id: uuid.UUID,
        skip: int = 0,
        limit: int = 100,
        sort_by: str | None = None,
        sort_order: str = "desc",
    ) -> tuple[list[Project], int]:
        """Get all projects in a specific workspace with optional sorting."""
        db_projects, total_count = self.mapping_crud.get_workspace_projects(
            db,
            workspace_id=workspace_id,
            skip=skip,
            limit=limit,
            sort_by=sort_by,
            sort_order=sort_order,
        )

        projects = [Project.model_validate(proj) for proj in db_projects]
        return projects, total_count

    def add_project_to_workspace(
        self,
        db: Session,
        workspace_id: uuid.UUID,
        project_id: uuid.UUID,
    ) -> bool:
        """Add an existing project to a workspace."""
        # Check if project exists
        try:
            self.base_service.get_project(db, project_id=project_id)
        except NotFoundError:
            raise NotFoundError(f"Project {project_id} not found")

        # Check if already in workspace
        if self.mapping_crud.is_project_in_workspace(
            db, workspace_id=workspace_id, project_id=project_id
        ):
            raise ValidationError(
                f"Project {project_id} is already in workspace {workspace_id}"
            )

        mapping = self.mapping_crud.add_project_to_workspace(
            db, workspace_id=workspace_id, project_id=project_id
        )
        return mapping is not None

    def remove_project_from_workspace(
        self, db: Session, workspace_id: uuid.UUID, project_id: uuid.UUID
    ) -> bool:
        """Remove a project from a workspace."""
        return self.mapping_crud.remove_project_from_workspace(
            db, workspace_id=workspace_id, project_id=project_id
        )

    def create_project_in_workspace(
        self,
        db: Session,
        workspace_id: uuid.UUID,
        project_data: Any,
    ) -> Project:
        """Create a new project and add it to a workspace."""
        # Create the project using base service
        project = self.base_service.create_project(db, obj_in=project_data)

        # Add to workspace
        self.mapping_crud.add_project_to_workspace(
            db, workspace_id=workspace_id, project_id=project.id
        )

        return project

    def get_project_workspaces(
        self, db: Session, project_id: uuid.UUID
    ) -> list[uuid.UUID]:
        """Get all workspaces that contain a specific project."""
        return self.mapping_crud.get_project_workspaces(db, project_id=project_id)

    def bulk_add_projects_to_workspace(
        self,
        db: Session,
        workspace_id: uuid.UUID,
        project_ids: list[uuid.UUID],
    ) -> int:
        """Add multiple projects to a workspace. Returns count of added mappings."""
        mappings = self.mapping_crud.bulk_add_projects_to_workspace(
            db, workspace_id=workspace_id, project_ids=project_ids
        )
        return len(mappings)


class WorkspaceAwareContextService:
    """Workspace-aware wrapper for context operations."""

    def __init__(self):
        self.base_service = context_service
        self.mapping_crud = workspace_mapping

    def get_contexts_in_workspace(
        self, db: Session, workspace_id: uuid.UUID, skip: int = 0, limit: int = 100
    ) -> tuple[list[Context], int]:
        """Get all contexts in a specific workspace."""
        db_contexts, total_count = self.mapping_crud.get_workspace_contexts(
            db, workspace_id=workspace_id, skip=skip, limit=limit
        )

        contexts = [Context.from_db(ctx) for ctx in db_contexts]
        return contexts, total_count

    def add_context_to_workspace(
        self,
        db: Session,
        workspace_id: uuid.UUID,
        context_id: uuid.UUID,
    ) -> bool:
        """Add an existing context to a workspace."""
        # Check if context exists (use CRUD directly; ContextService has no get_context)
        db_ctx = context_crud.get(db, id=context_id)
        if not db_ctx:
            raise NotFoundError(f"Context {context_id} not found")

        # Check if already in workspace
        if self.mapping_crud.is_context_in_workspace(
            db, workspace_id=workspace_id, context_id=context_id
        ):
            raise ValidationError(
                f"Context {context_id} is already in workspace {workspace_id}"
            )

        mapping = self.mapping_crud.add_context_to_workspace(
            db, workspace_id=workspace_id, context_id=context_id
        )
        return mapping is not None

    def remove_context_from_workspace(
        self, db: Session, workspace_id: uuid.UUID, context_id: uuid.UUID
    ) -> bool:
        """Remove a context from a workspace."""
        return self.mapping_crud.remove_context_from_workspace(
            db, workspace_id=workspace_id, context_id=context_id
        )

    def create_context_in_workspace(
        self,
        db: Session,
        workspace_id: uuid.UUID,
        context_data: Any,
    ) -> Context:
        """Create a new context and add it to a workspace."""
        # Create the context using base service
        context = self.base_service.create_context(db, context_data)

        # Add to workspace
        self.mapping_crud.add_context_to_workspace(
            db, workspace_id=workspace_id, context_id=context.id
        )

        return context

    def get_context_workspaces(
        self, db: Session, context_id: uuid.UUID
    ) -> list[uuid.UUID]:
        """Get all workspaces that contain a specific context."""
        return self.mapping_crud.get_context_workspaces(db, context_id=context_id)

    def bulk_add_contexts_to_workspace(
        self,
        db: Session,
        workspace_id: uuid.UUID,
        context_ids: list[uuid.UUID],
    ) -> int:
        """Add multiple contexts to a workspace. Returns count of added mappings."""
        mappings = self.mapping_crud.bulk_add_contexts_to_workspace(
            db, workspace_id=workspace_id, context_ids=context_ids
        )
        return len(mappings)

    def get_workspace_tags(
        self,
        db: Session,
        *,
        workspace_id: uuid.UUID,
    ) -> list[str]:
        """Return distinct tags for contexts in a workspace."""
        return self.mapping_crud.get_distinct_tags_in_workspace(
            db, workspace_id=workspace_id
        )

    def get_contexts_for_project_in_workspace(
        self,
        db: Session,
        *,
        workspace_id: uuid.UUID,
        project_id: uuid.UUID,
        skip: int = 0,
        limit: int = 100,
        sort_by: str | None = None,
        sort_order: str = "desc",
    ) -> tuple[list[Context], int]:
        """Return contexts that belong to both the workspace and the project.

        This provides a single-call alternative to fetching workspace contexts and project
        contexts separately on the client and intersecting there.
        """
        db_contexts, total_count = (
            self.mapping_crud.get_contexts_for_project_in_workspace(
                db,
                workspace_id=workspace_id,
                project_id=project_id,
                skip=skip,
                limit=limit,
                sort_by=sort_by,
                sort_order=sort_order,
            )
        )
        contexts = [Context.from_db(ctx) for ctx in db_contexts]
        return contexts, total_count

    def get_context_count_for_project_in_workspace(
        self,
        db: Session,
        *,
        workspace_id: uuid.UUID,
        project_id: uuid.UUID,
    ) -> int:
        return self.mapping_crud.get_context_count_for_project_in_workspace(
            db, workspace_id=workspace_id, project_id=project_id
        )

    def get_context_counts_for_projects_in_workspace(
        self,
        db: Session,
        *,
        workspace_id: uuid.UUID,
    ) -> dict[uuid.UUID, int]:
        """Get context counts for all projects in a workspace with optimized batch query.

        This method eliminates N+1 query issues by fetching all project context counts
        in a single database operation instead of individual queries per project.
        """
        return self.mapping_crud.get_context_counts_for_projects_in_workspace(
            db, workspace_id=workspace_id
        )


class WorkspaceStatsService:
    """Service for workspace statistics and analytics."""

    def __init__(self):
        self.mapping_crud = workspace_mapping

    def get_workspace_overview(
        self, db: Session, workspace_id: uuid.UUID
    ) -> dict[str, Any]:
        """Get comprehensive workspace statistics."""
        stats = self.mapping_crud.get_workspace_stats(db, workspace_id=workspace_id)

        return {
            "workspace_id": workspace_id,
            "totals": {
                "projects": stats["project_count"],
                "contexts": stats["context_count"],
            },
            "summary": {
                "total_items": stats["project_count"] + stats["context_count"],
                "has_content": stats["project_count"] > 0 or stats["context_count"] > 0,
            },
        }


# Create service instances
workspace_project_service = WorkspaceAwareProjectService()
workspace_context_service = WorkspaceAwareContextService()
workspace_stats_service = WorkspaceStatsService()
