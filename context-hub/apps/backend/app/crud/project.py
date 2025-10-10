"""
CRUD operations for the Project model.
"""

from typing import Any
from uuid import UUID

from sqlalchemy.orm import Session

from app.crud.base import CRUDBase
from app.models.project import ProjectCreate, ProjectUpdate
from app.models.project_db import ProjectDB
from app.models.workspace_project_db import WorkspaceProjectDB


class CRUDProject(CRUDBase[ProjectDB, ProjectCreate, ProjectUpdate]):
    def create(self, db: Session, *, obj_in: ProjectCreate) -> ProjectDB:
        """Create with field mapping for metadata -> project_metadata."""
        obj_in_data = obj_in.model_dump()
        # Map metadata to project_metadata for SQLAlchemy
        if "metadata" in obj_in_data:
            obj_in_data["project_metadata"] = obj_in_data.pop("metadata")
        # ProjectDB에는 workspace_id 컬럼이 없고, 워크스페이스 매핑은 별도 테이블로 관리됨.
        # 요청 스키마(ProjectCreate)에 포함된 workspace_id는 생성 시 제거한다.
        if "workspace_id" in obj_in_data:
            obj_in_data.pop("workspace_id", None)

        # status가 Enum인 경우 문자열 값으로 변환해 SQL 바인딩 오류를 방지
        status_val = obj_in_data.get("status")
        try:
            from app.models.project import (
                ProjectStatusEnum,
            )  # 지연 임포트로 순환참조 방지

            if isinstance(status_val, ProjectStatusEnum):
                obj_in_data["status"] = status_val.value
        except Exception:
            # 방어적: 문제가 생겨도 그대로 진행 (SQLAlchemy가 처리 가능하면 위임)
            pass

        db_obj = self.model(**obj_in_data)
        db.add(db_obj)
        db.commit()
        db.refresh(db_obj)
        return db_obj

    def update(
        self, db: Session, *, db_obj: ProjectDB, obj_in: ProjectUpdate | dict[str, Any]
    ) -> ProjectDB:
        """Update with field mapping for metadata -> project_metadata."""
        if isinstance(obj_in, dict):
            update_data = obj_in.copy()
        else:
            update_data = obj_in.model_dump(exclude_unset=True)

        # Map metadata to project_metadata for SQLAlchemy
        if "metadata" in update_data:
            update_data["project_metadata"] = update_data.pop("metadata")

        # status Enum -> 문자열로 변환
        try:
            from app.models.project import ProjectStatusEnum  # 지연 임포트

            if "status" in update_data and isinstance(
                update_data["status"], ProjectStatusEnum
            ):
                update_data["status"] = update_data["status"].value
        except Exception:
            pass

        for field in update_data:
            setattr(db_obj, field, update_data[field])
        db.add(db_obj)
        db.commit()
        db.refresh(db_obj)
        return db_obj

    def get_by_name(self, db: Session, *, name: str) -> ProjectDB | None:
        return db.query(ProjectDB).filter(ProjectDB.name == name).first()

    def get_by_name_in_workspace(
        self, db: Session, *, name: str, workspace_id: UUID
    ) -> ProjectDB | None:
        """워크스페이스 내에서 프로젝트명으로 검색"""
        return (
            db.query(ProjectDB)
            .join(WorkspaceProjectDB)
            .filter(
                ProjectDB.name == name, WorkspaceProjectDB.workspace_id == workspace_id
            )
            .first()
        )

    def get_multi_by_workspace(
        self,
        db: Session,
        *,
        workspace_id: UUID,
        skip: int = 0,
        limit: int = 100,
    ) -> list[ProjectDB]:
        """워크스페이스별 프로젝트 목록 조회"""
        return (
            db.query(ProjectDB)
            .join(WorkspaceProjectDB)
            .filter(WorkspaceProjectDB.workspace_id == workspace_id)
            .offset(skip)
            .limit(limit)
            .all()
        )


project = CRUDProject(ProjectDB)
