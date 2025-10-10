"""
Service layer for project-related business logic.
"""

from uuid import UUID

from sqlalchemy.orm import Session

from app.core.exceptions import AlreadyExistsError, NotFoundError
from app.crud.context import context_crud
from app.crud.project import project as project_crud
from app.crud.project_context import project_context as pc_crud
from app.crud.workspace_mapping import workspace_mapping
from app.models.project import ProjectCreate, ProjectUpdate
from app.models.project_context import ProjectContextCreate
from app.models.project_db import ProjectDB


class ProjectService:
    def get_project(self, db: Session, *, project_id: UUID) -> ProjectDB:
        project_db = project_crud.get(db, id=project_id)
        if not project_db:
            raise NotFoundError("Project not found")
        return project_db

    def create_project(self, db: Session, *, obj_in: ProjectCreate) -> ProjectDB:
        """프로젝트 생성 (전역 중복 검사 제거).

        워크스페이스 기능 도입에 따라 전역 UNIQUE 제약을 제거하였고,
        중복 허용/차단은 워크스페이스 범위에서만 적용합니다.
        따라서 전역 생성 경로에서도 전역 중복 검사는 수행하지 않습니다.
        """
        return project_crud.create(db, obj_in=obj_in)

    def create_project_in_workspace(
        self, db: Session, *, obj_in: ProjectCreate, workspace_id: UUID
    ) -> ProjectDB:
        """워크스페이스별로 프로젝트를 생성합니다."""
        # 워크스페이스별 중복 검사
        existing = project_crud.get_by_name_in_workspace(
            db, name=obj_in.name, workspace_id=workspace_id
        )
        if existing:
            raise AlreadyExistsError(
                f"Project with name '{obj_in.name}' already exists in this workspace"
            )

        # 프로젝트 생성
        project = project_crud.create(db, obj_in=obj_in)

        # 워크스페이스에 매핑
        workspace_mapping.add_project_to_workspace(
            db, workspace_id=workspace_id, project_id=project.id
        )

        return project

    def update_project(
        self, db: Session, *, project_id: UUID, obj_in: ProjectUpdate
    ) -> ProjectDB:
        project_db = self.get_project(db, project_id=project_id)
        return project_crud.update(db, db_obj=project_db, obj_in=obj_in)

    def delete_project(self, db: Session, *, project_id: UUID) -> ProjectDB:
        project_db = self.get_project(db, project_id=project_id)
        return project_crud.remove(db, id=project_db.id)

    def add_context_to_project(
        self, db: Session, *, project_id: UUID, context_id: UUID
    ) -> None:
        # Ensure project exists
        project_db = self.get_project(db, project_id=project_id)

        # Ensure context exists
        context_db = context_crud.get(db, id=context_id)
        if not context_db:
            raise NotFoundError(f"Context with ID {context_id} not found")

        link_in = ProjectContextCreate(project_id=project_db.id, context_id=context_id)
        pc_crud.add_context_to_project(db, obj_in=link_in)

    def remove_context_from_project(
        self, db: Session, *, project_id: UUID, context_id: UUID
    ) -> None:
        pc_crud.remove_context_from_project(
            db, project_id=project_id, context_id=context_id
        )

    def get_contexts_for_project(self, db: Session, *, project_id: UUID) -> list:
        """Get all contexts associated with a specific project."""
        project = self.get_project(db, project_id=project_id)
        return project.contexts

    def get_context_count_for_project(self, db: Session, *, project_id: UUID) -> int:
        """Get the count of contexts associated with a specific project.

        Optimized version that uses a COUNT query instead of loading all context objects.
        This prevents unnecessary memory usage and network I/O.
        """
        # Ensure project exists first
        self.get_project(db, project_id=project_id)

        # Use optimized count query from CRUD layer
        return pc_crud.get_context_count_for_project(db, project_id=project_id)

    def get_all_projects(
        self, db: Session, *, sort_by: str = "created_at", sort_order: str = "desc"
    ):
        """Get all projects with sorting."""
        return project_crud.get_multi(db, sort_by=sort_by, sort_order=sort_order)

    def get_all_project_context_counts(
        self, db: Session, *, sort_by: str = "created_at", sort_order: str = "desc"
    ) -> dict[str, int]:
        """Get context counts for all projects in a single optimized query.

        This method solves the N+1 query problem by using a single JOIN + GROUP BY + COUNT query
        instead of loading all projects and then querying each project's contexts separately.

        Performance improvement:
        - Before: 1 + N queries (1 for projects + N for each project's contexts)
        - After: 1 query (single JOIN with COUNT aggregation)

        Args:
            sort_by: Currently unused in optimized version, but kept for API compatibility
            sort_order: Currently unused in optimized version, but kept for API compatibility

        Returns:
            dict[str, int]: Dictionary mapping project_id (as string) to context count
        """
        # Use the optimized single-query approach from CRUD layer
        return pc_crud.get_all_project_context_counts(db)

    def check_project_name_exists(self, db: Session, *, name: str) -> bool:
        """Check if a project name already exists globally."""
        existing_project = project_crud.get_by_name(db, name=name)
        return existing_project is not None

    def check_project_name_exists_in_workspace(
        self, db: Session, *, name: str, workspace_id: UUID
    ) -> bool:
        """Check if a project name already exists within a specific workspace."""
        existing_project = project_crud.get_by_name_in_workspace(
            db, name=name, workspace_id=workspace_id
        )
        return existing_project is not None


project_service = ProjectService()
