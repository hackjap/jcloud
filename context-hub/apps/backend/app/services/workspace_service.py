"""
Workspace service for Context Hub.

Handles business logic for workspace management operations.
"""

import uuid
from typing import Any

from sqlalchemy.orm import Session

from app.core.exceptions import NotFoundError, ValidationError
from app.crud.workspace import workspace as workspace_crud
from app.models.project_db import ProjectDB
from app.models.workspace import Workspace, WorkspaceCreate, WorkspaceUpdate
from app.models.workspace_db import WorkspaceDB


class WorkspaceService:
    """Service for workspace-related operations."""

    def __init__(self):
        self.crud = workspace_crud

    def create_workspace(
        self, db: Session, workspace_data: WorkspaceCreate
    ) -> Workspace:
        """
        Create a new workspace.

        Args:
            db: Database session
            workspace_data: Workspace creation data

        Returns:
            Created workspace

        Raises:
            ValidationError: If workspace name is already taken
        """
        try:
            db_workspace = self.crud.create_with_validation(db, obj_in=workspace_data)
            return Workspace.model_validate(db_workspace)
        except ValueError as e:
            raise ValidationError(str(e))

    def get_workspace(self, db: Session, workspace_id: uuid.UUID) -> Workspace:
        """
        Get workspace by ID.

        Args:
            db: Database session
            workspace_id: Workspace ID

        Returns:
            Workspace data

        Raises:
            NotFoundError: If workspace not found
        """
        db_workspace = self.crud.get(db, id=workspace_id)
        if not db_workspace:
            raise NotFoundError(f"Workspace {workspace_id} not found")

        return Workspace.model_validate(db_workspace)

    def get_workspace_by_name(self, db: Session, name: str) -> Workspace:
        """
        Get workspace by name.

        Args:
            db: Database session
            name: Workspace name

        Returns:
            Workspace data

        Raises:
            NotFoundError: If workspace not found
        """
        db_workspace = self.crud.get_by_name(db, name=name)
        if not db_workspace:
            raise NotFoundError(f"Workspace '{name}' not found")

        return Workspace.model_validate(db_workspace)

    def list_workspaces(
        self, db: Session, skip: int = 0, limit: int = 100, status: str | None = None
    ) -> tuple[list[Workspace], int]:
        """
        List workspaces with optional filtering.

        Args:
            db: Database session
            skip: Number of records to skip
            limit: Maximum number of records to return
            status: Filter by workspace status

        Returns:
            Tuple of (workspaces, total_count)
        """
        if status:
            db_workspaces = self.crud.get_multi_by_status(
                db, status=status, skip=skip, limit=limit
            )
            total_count = self.crud.count_by_status(db, status=status)
        else:
            db_workspaces = self.crud.get_multi(db, skip=skip, limit=limit)
            total_count = self.crud.count(db)

        workspaces = [Workspace.model_validate(ws) for ws in db_workspaces]
        return workspaces, total_count

    def search_workspaces(
        self,
        db: Session,
        query: str | None = None,
        status: str | None = None,
        skip: int = 0,
        limit: int = 100,
    ) -> tuple[list[Workspace], int]:
        """
        Search workspaces with filters.

        Args:
            db: Database session
            query: Search query for name/description
            status: Filter by workspace status
            skip: Number of records to skip
            limit: Maximum number of records to return

        Returns:
            Tuple of (workspaces, total_count)
        """
        db_workspaces, total_count = self.crud.search_workspaces(
            db, query=query, status=status, skip=skip, limit=limit
        )

        workspaces = [Workspace.model_validate(ws) for ws in db_workspaces]
        return workspaces, total_count

    def update_workspace(
        self, db: Session, workspace_id: uuid.UUID, workspace_update: WorkspaceUpdate
    ) -> Workspace:
        """
        Update a workspace.

        Args:
            db: Database session
            workspace_id: Workspace ID to update
            workspace_update: Update data

        Returns:
            Updated workspace

        Raises:
            NotFoundError: If workspace not found
            ValidationError: If validation fails
        """
        db_workspace = self.crud.get(db, id=workspace_id)
        if not db_workspace:
            raise NotFoundError(f"Workspace {workspace_id} not found")

        try:
            updated_workspace = self.crud.update_with_validation(
                db, db_obj=db_workspace, obj_in=workspace_update
            )
            return Workspace.model_validate(updated_workspace)
        except ValueError as e:
            raise ValidationError(str(e))

    def delete_workspace(self, db: Session, workspace_id: uuid.UUID) -> bool:
        """
        워크스페이스 소프트 삭제.

        Args:
            db: DB 세션
            workspace_id: 삭제할 워크스페이스 ID

        Returns:
            True if deleted successfully

        Raises:
            NotFoundError: 워크스페이스가 존재하지 않을 때
        """
        db_workspace = self.crud.get(db, id=workspace_id)
        if not db_workspace:
            raise NotFoundError(f"Workspace {workspace_id} not found")

        # 정책 변경: 특정 이름(예: 'Default')에 대한 삭제 방지 로직을 제거했습니다.
        self.crud.soft_delete(db, id=workspace_id)
        return True

    def get_workspace_stats(
        self, db: Session, workspace_id: uuid.UUID
    ) -> dict[str, Any]:
        """
        Get workspace statistics.

        Args:
            db: Database session
            workspace_id: Workspace ID

        Returns:
            Workspace statistics

        Raises:
            NotFoundError: If workspace not found
        """
        db_workspace = self.crud.get(db, id=workspace_id)
        if not db_workspace:
            raise NotFoundError(f"Workspace {workspace_id} not found")

        # Get related counts
        project_count = len(db_workspace.projects)
        context_count = len(db_workspace.contexts)

        return {
            "workspace_id": workspace_id,
            "workspace_name": db_workspace.name,
            "project_count": project_count,
            "context_count": context_count,
            "status": db_workspace.status,
            "created_at": db_workspace.created_at,
            "updated_at": db_workspace.updated_at,
        }

    def get_project_by_name_in_workspace(
        self, db: Session, workspace_id: uuid.UUID, project_name: str
    ) -> ProjectDB:
        """
        워크스페이스 내에서 프로젝트 이름으로 프로젝트 조회.

        Args:
            db: Database session
            workspace_id: 워크스페이스 ID
            project_name: 프로젝트 이름

        Returns:
            프로젝트 정보

        Raises:
            NotFoundError: 워크스페이스 또는 프로젝트가 존재하지 않을 때
        """
        # 1. 워크스페이스 존재 확인
        db_workspace = self.crud.get(db, id=workspace_id)
        if not db_workspace:
            raise NotFoundError(f"Workspace {workspace_id} not found")

        # 2. 해당 워크스페이스 내에서 프로젝트 찾기 (many-to-many 관계 사용)
        project = (
            db.query(ProjectDB)
            .join(ProjectDB.workspaces)
            .filter(ProjectDB.name == project_name, WorkspaceDB.id == workspace_id)
            .first()
        )

        if not project:
            raise NotFoundError(
                f"Project '{project_name}' not found in workspace '{db_workspace.name}'"
            )

        return project


# Create service instance
workspace_service = WorkspaceService()
