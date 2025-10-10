"""
CRUD operations for the Project-Context mapping.
"""

from uuid import UUID

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models.project_context import ProjectContextCreate
from app.models.project_context_db import ProjectContextDB
from app.models.project_db import ProjectDB


class CRUDProjectContext:
    def add_context_to_project(
        self, db: Session, *, obj_in: ProjectContextCreate
    ) -> ProjectContextDB:
        # Check if the link already exists
        existing_link = (
            db.query(ProjectContextDB)
            .filter_by(project_id=obj_in.project_id, context_id=obj_in.context_id)
            .first()
        )
        if existing_link:
            # Return existing link instead of raising error (idempotent behavior)
            return existing_link

        db_obj = ProjectContextDB(**obj_in.model_dump())
        db.add(db_obj)
        db.commit()
        db.refresh(db_obj)
        return db_obj

    def remove_context_from_project(
        self, db: Session, *, project_id: UUID, context_id: UUID
    ) -> ProjectContextDB | None:
        """Remove a specific context from a project. Returns None if link doesn't exist."""
        db_obj = (
            db.query(ProjectContextDB)
            .filter_by(project_id=project_id, context_id=context_id)
            .first()
        )
        if not db_obj:
            # 멱등성 보장: 이미 존재하지 않는 연결을 삭제하려고 해도 성공 처리
            return None

        db.delete(db_obj)
        db.commit()
        return db_obj

    def get_contexts_for_project(self, db: Session, *, project_id: UUID) -> list[UUID]:
        """Get all context IDs linked to a specific project."""
        links = db.query(ProjectContextDB).filter_by(project_id=project_id).all()
        return [link.context_id for link in links]

    def get_project_for_context(self, db: Session, *, context_id: UUID) -> UUID | None:
        """Get the project ID that a specific context is linked to."""
        link = db.query(ProjectContextDB).filter_by(context_id=context_id).first()
        return link.project_id if link else None

    def get_context_count_for_project(self, db: Session, *, project_id: UUID) -> int:
        """Get the count of contexts associated with a specific project using efficient COUNT query."""
        return (
            db.query(ProjectContextDB)
            .filter(ProjectContextDB.project_id == project_id)
            .count()
        )

    def get_all_project_context_counts(self, db: Session) -> dict[str, int]:
        """Get context counts for all projects in a single efficient query.

        This method solves the N+1 query problem by using a single JOIN + GROUP BY + COUNT query
        instead of querying each project separately.

        Returns:
            dict[str, int]: Dictionary mapping project_id (as string) to context count
        """
        result = (
            db.query(
                ProjectDB.id,
                func.count(ProjectContextDB.context_id).label("context_count"),
            )
            .outerjoin(ProjectContextDB, ProjectDB.id == ProjectContextDB.project_id)
            .group_by(ProjectDB.id)
            .all()
        )

        return {str(project_id): count for project_id, count in result}


project_context = CRUDProjectContext()
