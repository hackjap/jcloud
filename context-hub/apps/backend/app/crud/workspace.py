"""
CRUD operations for Workspace management.

Provides database operations for creating, reading, updating, and deleting workspaces.
"""

import uuid
from typing import Any

from sqlalchemy import and_
from sqlalchemy.orm import Session

from app.crud.base import CRUDBase
from app.models.workspace import WorkspaceCreate, WorkspaceUpdate
from app.models.workspace_db import WorkspaceDB


class CRUDWorkspace(CRUDBase[WorkspaceDB, WorkspaceCreate, WorkspaceUpdate]):
    """CRUD operations for Workspace."""

    def get(self, db: Session, id: uuid.UUID) -> WorkspaceDB | None:
        """Get workspace by ID (excluding soft deleted)."""
        return (
            db.query(WorkspaceDB)
            .filter(and_(WorkspaceDB.id == id, WorkspaceDB.is_deleted == False))
            .first()
        )

    def get_multi(
        self,
        db: Session,
        *,
        skip: int = 0,
        limit: int = 100,
        sort_by: str | None = None,
        sort_order: str = "asc",
    ) -> list[WorkspaceDB]:
        """Get multiple workspaces (excluding soft deleted)."""
        query = db.query(WorkspaceDB).filter(WorkspaceDB.is_deleted == False)

        # Apply sorting if specified
        if sort_by and hasattr(WorkspaceDB, sort_by):
            sort_column = getattr(WorkspaceDB, sort_by)
            if sort_order.lower() == "desc":
                query = query.order_by(sort_column.desc())
            else:
                query = query.order_by(sort_column.asc())

        return query.offset(skip).limit(limit).all()

    def count(self, db: Session) -> int:
        """Count workspaces (excluding soft deleted)."""
        return db.query(WorkspaceDB).filter(WorkspaceDB.is_deleted == False).count()

    def soft_delete(self, db: Session, *, id: uuid.UUID) -> WorkspaceDB | None:
        """Soft delete a workspace by setting is_deleted=True."""
        db_workspace = self.get(db, id=id)
        if db_workspace:
            db_workspace.is_deleted = True
            db.add(db_workspace)
            db.commit()
            db.refresh(db_workspace)
        return db_workspace

    def restore(self, db: Session, *, id: uuid.UUID) -> WorkspaceDB | None:
        """Restore a soft deleted workspace."""
        db_workspace = db.query(WorkspaceDB).filter(WorkspaceDB.id == id).first()
        if db_workspace and db_workspace.is_deleted:
            db_workspace.is_deleted = False
            db.add(db_workspace)
            db.commit()
            db.refresh(db_workspace)
        return db_workspace

    def get_by_name(self, db: Session, *, name: str) -> WorkspaceDB | None:
        """Get workspace by name (excluding soft deleted)."""
        return (
            db.query(WorkspaceDB)
            .filter(and_(WorkspaceDB.name == name, WorkspaceDB.is_deleted == False))
            .first()
        )

    def get_multi_by_status(
        self, db: Session, *, status: str, skip: int = 0, limit: int = 100
    ) -> list[WorkspaceDB]:
        """Get multiple workspaces by status (excluding soft deleted)."""
        return (
            db.query(self.model)
            .filter(and_(WorkspaceDB.status == status, WorkspaceDB.is_deleted == False))
            .offset(skip)
            .limit(limit)
            .all()
        )

    def count_by_status(self, db: Session, *, status: str) -> int:
        """Get count of workspaces by status (excluding soft deleted)."""
        return (
            db.query(self.model)
            .filter(and_(WorkspaceDB.status == status, WorkspaceDB.is_deleted == False))
            .count()
        )

    def search_workspaces(
        self,
        db: Session,
        *,
        query: str | None = None,
        status: str | None = None,
        skip: int = 0,
        limit: int = 100,
    ) -> tuple[list[WorkspaceDB], int]:
        """
        Search workspaces with optional filters (excluding soft deleted).

        Returns tuple of (workspaces, total_count).
        """
        db_query = db.query(self.model)

        # Apply filters
        filters = [WorkspaceDB.is_deleted == False]  # Always exclude soft deleted

        if query:
            filters.append(
                WorkspaceDB.name.ilike(f"%{query}%")
                | WorkspaceDB.description.ilike(f"%{query}%")
            )

        if status:
            filters.append(WorkspaceDB.status == status)

        db_query = db_query.filter(and_(*filters))

        # Get total count
        total_count = db_query.count()

        # Apply pagination and ordering
        workspaces = (
            db_query.order_by(WorkspaceDB.created_at.desc())
            .offset(skip)
            .limit(limit)
            .all()
        )

        return workspaces, total_count

    def is_name_taken(
        self, db: Session, *, name: str, exclude_id: uuid.UUID | None = None
    ) -> bool:
        """Check if workspace name is already taken (excluding soft deleted)."""
        query = db.query(WorkspaceDB).filter(
            and_(WorkspaceDB.name == name, WorkspaceDB.is_deleted == False)
        )

        if exclude_id:
            query = query.filter(WorkspaceDB.id != exclude_id)

        return query.first() is not None

    def create_with_validation(
        self, db: Session, *, obj_in: WorkspaceCreate
    ) -> WorkspaceDB:
        """Create workspace with name validation."""
        if self.is_name_taken(db, name=obj_in.name):
            raise ValueError(f"Workspace name '{obj_in.name}' is already taken")

        return self.create(db, obj_in=obj_in)

    def update_with_validation(
        self,
        db: Session,
        *,
        db_obj: WorkspaceDB,
        obj_in: WorkspaceUpdate | dict[str, Any],
    ) -> WorkspaceDB:
        """Update workspace with name validation."""
        if isinstance(obj_in, dict):
            update_data = obj_in
        else:
            update_data = obj_in.model_dump(exclude_unset=True)

        # Check name uniqueness if name is being updated
        if "name" in update_data and update_data["name"]:
            new_name = update_data["name"]
            if self.is_name_taken(db, name=new_name, exclude_id=db_obj.id):
                raise ValueError(f"Workspace name '{new_name}' is already taken")

        return self.update(db, db_obj=db_obj, obj_in=update_data)


# Create workspace CRUD instance
workspace = CRUDWorkspace(WorkspaceDB)
