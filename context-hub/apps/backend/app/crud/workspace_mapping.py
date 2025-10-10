"""
CRUD operations for Workspace mapping management.

Provides database operations for workspace-project and workspace-context mappings.
"""

import uuid
from typing import Any

from sqlalchemy import and_
from sqlalchemy.orm import Session

from app.models.context_db import ContextDB
from app.models.project_context_db import ProjectContextDB
from app.models.project_db import ProjectDB
from app.models.workspace_context_db import WorkspaceContextDB
from app.models.workspace_project_db import WorkspaceProjectDB


class CRUDWorkspaceMapping:
    """CRUD operations for Workspace mappings."""

    # ========================================
    # Workspace-Project Mapping Operations
    # ========================================

    def add_project_to_workspace(
        self, db: Session, *, workspace_id: uuid.UUID, project_id: uuid.UUID
    ) -> WorkspaceProjectDB:
        """Add a project to a workspace."""
        mapping = WorkspaceProjectDB(workspace_id=workspace_id, project_id=project_id)
        db.add(mapping)
        db.commit()
        db.refresh(mapping)
        return mapping

    def remove_project_from_workspace(
        self, db: Session, *, workspace_id: uuid.UUID, project_id: uuid.UUID
    ) -> bool:
        """Remove a project from a workspace."""
        mapping = (
            db.query(WorkspaceProjectDB)
            .filter(
                and_(
                    WorkspaceProjectDB.workspace_id == workspace_id,
                    WorkspaceProjectDB.project_id == project_id,
                )
            )
            .first()
        )

        if mapping:
            db.delete(mapping)
            db.commit()
            return True
        return False

    def get_workspace_projects(
        self,
        db: Session,
        *,
        workspace_id: uuid.UUID,
        skip: int = 0,
        limit: int = 100,
        sort_by: str | None = None,
        sort_order: str = "desc",
    ) -> tuple[list[ProjectDB], int]:
        """Get all projects in a workspace with optional sorting."""
        query = (
            db.query(ProjectDB)
            .join(WorkspaceProjectDB)
            .filter(WorkspaceProjectDB.workspace_id == workspace_id)
        )

        total_count = query.count()

        # Apply sorting if specified
        if sort_by:
            sort_col = getattr(ProjectDB, sort_by, None)
            if sort_col is not None:
                if sort_order.lower() == "desc":
                    query = query.order_by(sort_col.desc())
                else:
                    query = query.order_by(sort_col.asc())

        projects = query.offset(skip).limit(limit).all()

        return projects, total_count

    def get_project_workspaces(
        self, db: Session, *, project_id: uuid.UUID
    ) -> list[uuid.UUID]:
        """Get all workspaces that contain a project."""
        workspace_ids = (
            db.query(WorkspaceProjectDB.workspace_id)
            .filter(WorkspaceProjectDB.project_id == project_id)
            .all()
        )

        return [ws_id[0] for ws_id in workspace_ids]

    def is_project_in_workspace(
        self, db: Session, *, workspace_id: uuid.UUID, project_id: uuid.UUID
    ) -> bool:
        """Check if a project is in a workspace."""
        mapping = (
            db.query(WorkspaceProjectDB)
            .filter(
                and_(
                    WorkspaceProjectDB.workspace_id == workspace_id,
                    WorkspaceProjectDB.project_id == project_id,
                )
            )
            .first()
        )

        return mapping is not None

    def bulk_add_projects_to_workspace(
        self,
        db: Session,
        *,
        workspace_id: uuid.UUID,
        project_ids: list[uuid.UUID],
    ) -> list[WorkspaceProjectDB]:
        """Add multiple projects to a workspace."""
        mappings = []
        for project_id in project_ids:
            # Skip if mapping already exists
            if not self.is_project_in_workspace(
                db, workspace_id=workspace_id, project_id=project_id
            ):
                mapping = WorkspaceProjectDB(
                    workspace_id=workspace_id,
                    project_id=project_id,
                )
                mappings.append(mapping)

        if mappings:
            db.add_all(mappings)
            db.commit()
            for mapping in mappings:
                db.refresh(mapping)

        return mappings

    # ========================================
    # Workspace-Context Mapping Operations
    # ========================================

    def add_context_to_workspace(
        self,
        db: Session,
        *,
        workspace_id: uuid.UUID,
        context_id: uuid.UUID,
    ) -> WorkspaceContextDB:
        """Add a context to a workspace."""
        mapping = WorkspaceContextDB(
            workspace_id=workspace_id,
            context_id=context_id,
        )
        db.add(mapping)
        db.commit()
        db.refresh(mapping)
        return mapping

    def remove_context_from_workspace(
        self, db: Session, *, workspace_id: uuid.UUID, context_id: uuid.UUID
    ) -> bool:
        """Remove a context from a workspace."""
        mapping = (
            db.query(WorkspaceContextDB)
            .filter(
                and_(
                    WorkspaceContextDB.workspace_id == workspace_id,
                    WorkspaceContextDB.context_id == context_id,
                )
            )
            .first()
        )

        if mapping:
            db.delete(mapping)
            db.commit()
            return True
        return False

    def get_workspace_contexts(
        self, db: Session, *, workspace_id: uuid.UUID, skip: int = 0, limit: int = 100
    ) -> tuple[list[ContextDB], int]:
        """Get all contexts in a workspace."""
        query = (
            db.query(ContextDB)
            .join(WorkspaceContextDB)
            .filter(WorkspaceContextDB.workspace_id == workspace_id)
        )

        total_count = query.count()
        contexts = query.offset(skip).limit(limit).all()

        return contexts, total_count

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
    ) -> tuple[list[ContextDB], int]:
        """Get contexts that are both in the given workspace and mapped to the given project.

        Performs a JOIN across workspace_contexts and project_contexts to return only the
        intersection set. Supports pagination and basic sorting by ContextDB columns.
        """
        base = (
            db.query(ContextDB)
            .join(WorkspaceContextDB, WorkspaceContextDB.context_id == ContextDB.id)
            .join(ProjectContextDB, ProjectContextDB.context_id == ContextDB.id)
            .filter(
                WorkspaceContextDB.workspace_id == workspace_id,
                ProjectContextDB.project_id == project_id,
            )
        )

        # Count via separate query to avoid ORDER BY side effects
        from sqlalchemy import func as sa_func

        total_count = (
            db.query(sa_func.count(ContextDB.id))
            .select_from(ContextDB)
            .join(WorkspaceContextDB, WorkspaceContextDB.context_id == ContextDB.id)
            .join(ProjectContextDB, ProjectContextDB.context_id == ContextDB.id)
            .filter(
                WorkspaceContextDB.workspace_id == workspace_id,
                ProjectContextDB.project_id == project_id,
            )
        ).scalar() or 0

        # Apply sorting/paging on main query
        if sort_by:
            sort_col = getattr(ContextDB, sort_by, None)
            if sort_col is not None:
                base = base.order_by(
                    sort_col.asc() if sort_order == "asc" else sort_col.desc()
                )

        contexts = base.offset(skip).limit(limit).all()
        return contexts, total_count

    def get_context_count_for_project_in_workspace(
        self,
        db: Session,
        *,
        workspace_id: uuid.UUID,
        project_id: uuid.UUID,
    ) -> int:
        """Get count of contexts in the intersection of workspace and project."""
        query = (
            db.query(ContextDB.id)
            .join(WorkspaceContextDB, WorkspaceContextDB.context_id == ContextDB.id)
            .join(ProjectContextDB, ProjectContextDB.context_id == ContextDB.id)
            .filter(
                WorkspaceContextDB.workspace_id == workspace_id,
                ProjectContextDB.project_id == project_id,
            )
        )
        return query.count()

    def get_context_counts_for_projects_in_workspace(
        self,
        db: Session,
        *,
        workspace_id: uuid.UUID,
    ) -> dict[uuid.UUID, int]:
        """Get context counts for all projects in a workspace with a single optimized query.

        This method solves the N+1 query problem by using GROUP BY to aggregate
        context counts for all projects at once, instead of individual queries per project.
        """
        from sqlalchemy import func

        results = (
            db.query(
                ProjectContextDB.project_id,
                func.count(ProjectContextDB.context_id).label("context_count"),
            )
            .join(
                WorkspaceContextDB,
                WorkspaceContextDB.context_id == ProjectContextDB.context_id,
            )
            .filter(WorkspaceContextDB.workspace_id == workspace_id)
            .group_by(ProjectContextDB.project_id)
            .all()
        )

        return {project_id: count for project_id, count in results}

    def get_context_workspaces(
        self, db: Session, *, context_id: uuid.UUID
    ) -> list[uuid.UUID]:
        """Get all workspaces that contain a context."""
        workspace_ids = (
            db.query(WorkspaceContextDB.workspace_id)
            .filter(WorkspaceContextDB.context_id == context_id)
            .all()
        )

        return [ws_id[0] for ws_id in workspace_ids]

    def is_context_in_workspace(
        self, db: Session, *, workspace_id: uuid.UUID, context_id: uuid.UUID
    ) -> bool:
        """Check if a context is in a workspace."""
        mapping = (
            db.query(WorkspaceContextDB)
            .filter(
                and_(
                    WorkspaceContextDB.workspace_id == workspace_id,
                    WorkspaceContextDB.context_id == context_id,
                )
            )
            .first()
        )

        return mapping is not None

    def bulk_add_contexts_to_workspace(
        self,
        db: Session,
        *,
        workspace_id: uuid.UUID,
        context_ids: list[uuid.UUID],
    ) -> list[WorkspaceContextDB]:
        """Add multiple contexts to a workspace."""
        mappings = []
        for context_id in context_ids:
            # Skip if mapping already exists
            if not self.is_context_in_workspace(
                db, workspace_id=workspace_id, context_id=context_id
            ):
                mapping = WorkspaceContextDB(
                    workspace_id=workspace_id,
                    context_id=context_id,
                )
                mappings.append(mapping)

        if mappings:
            db.add_all(mappings)
            db.commit()
            for mapping in mappings:
                db.refresh(mapping)

        return mappings

    # ========================================
    # Utility Operations
    # ========================================

    def get_distinct_tags_in_workspace(
        self,
        db: Session,
        *,
        workspace_id: uuid.UUID,
    ) -> list[str]:
        """Return distinct tags for contexts mapped to the given workspace.

        Uses a SQL query to extract unique tag strings from JSON metadata on the
        contexts table, filtered by workspace-context mappings.
        """
        from sqlalchemy import text as sa_text

        # Use COALESCE to guard when metadata->'tags' is null
        query = sa_text(
            """
            SELECT DISTINCT json_array_elements_text(
                COALESCE(c.metadata->'tags', '[]'::json)
            ) AS tag
            FROM workspace_contexts wc
            JOIN contexts c ON c.id = wc.context_id
            WHERE wc.workspace_id = :ws_id
              AND c.metadata->'tags' IS NOT NULL
              AND json_array_length(COALESCE(c.metadata->'tags', '[]'::json)) > 0
            """
        )
        result = db.execute(query, {"ws_id": str(workspace_id)})
        # Filter out nulls and ensure uniqueness, then sort
        tags = {row[0] for row in result if row[0]}
        return sorted(list(tags))

    def get_workspace_stats(
        self, db: Session, *, workspace_id: uuid.UUID
    ) -> dict[str, Any]:
        """Get workspace statistics including project and context counts."""
        project_count = (
            db.query(WorkspaceProjectDB)
            .filter(WorkspaceProjectDB.workspace_id == workspace_id)
            .count()
        )

        context_count = (
            db.query(WorkspaceContextDB)
            .filter(WorkspaceContextDB.workspace_id == workspace_id)
            .count()
        )

        return {
            "workspace_id": workspace_id,
            "project_count": project_count,
            "context_count": context_count,
        }

    def remove_all_workspace_mappings(
        self, db: Session, *, workspace_id: uuid.UUID
    ) -> bool:
        """Remove all mappings for a workspace (useful for workspace deletion)."""
        # Remove project mappings
        db.query(WorkspaceProjectDB).filter(
            WorkspaceProjectDB.workspace_id == workspace_id
        ).delete()

        # Remove context mappings
        db.query(WorkspaceContextDB).filter(
            WorkspaceContextDB.workspace_id == workspace_id
        ).delete()
        # Commit and return
        db.commit()
        return True


# Create workspace mapping CRUD instance
workspace_mapping = CRUDWorkspaceMapping()
