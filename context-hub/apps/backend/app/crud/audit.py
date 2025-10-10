"""CRUD operations for Audit Log model."""

from datetime import datetime
from uuid import UUID

from sqlalchemy import desc
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.exceptions import DatabaseError
from app.models.audit import AuditLogCreate
from app.models.audit_db import AuditLogDB


class AuditCRUD:
    """CRUD operations for Audit Log model."""

    def create(self, db: Session, *, obj_in: AuditLogCreate) -> AuditLogDB:
        """
        Create a new audit log entry.

        Args:
            db: Database session
            obj_in: Audit log creation data

        Returns:
            AuditLogDB: Created audit log instance

        Raises:
            DatabaseError: If database operation fails
        """
        try:
            db_obj = AuditLogDB(
                action=obj_in.action,
                table_name=obj_in.table_name,
                record_id=obj_in.record_id,
                old_values=obj_in.old_values,
                new_values=obj_in.new_values,
                user_id=obj_in.user_id,
                ip_address=obj_in.ip_address,
                user_agent=obj_in.user_agent,
            )
            db.add(db_obj)
            db.commit()
            db.refresh(db_obj)
            return db_obj
        except SQLAlchemyError as e:
            db.rollback()
            raise DatabaseError(f"Failed to create audit log: {str(e)}")
        except Exception as e:
            db.rollback()
            raise DatabaseError(f"Unexpected error creating audit log: {str(e)}")

    def get(self, db: Session, id: UUID) -> AuditLogDB | None:
        """
        Get audit log by ID.

        Args:
            db: Database session
            id: Audit log ID

        Returns:
            Optional[AuditLogDB]: Audit log instance if found
        """
        return db.query(AuditLogDB).filter(AuditLogDB.id == id).first()

    def get_multi(
        self,
        db: Session,
        *,
        skip: int = 0,
        limit: int = 100,
        action: str | None = None,
        table_name: str | None = None,
        record_id: UUID | None = None,
        user_id: UUID | None = None,
        start_date: datetime | None = None,
        end_date: datetime | None = None,
    ) -> list[AuditLogDB]:
        """
        Get multiple audit logs with filters.

        Args:
            db: Database session
            skip: Number of records to skip
            limit: Maximum number of records to return
            action: Filter by action
            table_name: Filter by table name
            record_id: Filter by record ID
            user_id: Filter by user ID
            start_date: Filter by start date
            end_date: Filter by end date

        Returns:
            List[AuditLogDB]: List of audit log instances
        """
        query = db.query(AuditLogDB)

        if action:
            query = query.filter(AuditLogDB.action == action)

        if table_name:
            query = query.filter(AuditLogDB.table_name == table_name)

        if record_id:
            query = query.filter(AuditLogDB.record_id == record_id)

        if user_id:
            query = query.filter(AuditLogDB.user_id == user_id)

        if start_date:
            query = query.filter(AuditLogDB.created_at >= start_date)

        if end_date:
            query = query.filter(AuditLogDB.created_at <= end_date)

        return (
            query.order_by(desc(AuditLogDB.created_at)).offset(skip).limit(limit).all()
        )

    def count(
        self,
        db: Session,
        *,
        action: str | None = None,
        table_name: str | None = None,
        user_id: UUID | None = None,
        start_date: datetime | None = None,
        end_date: datetime | None = None,
    ) -> int:
        """
        Count audit logs with filters.

        Args:
            db: Database session
            action: Filter by action
            table_name: Filter by table name
            user_id: Filter by user ID
            start_date: Filter by start date
            end_date: Filter by end date

        Returns:
            int: Number of audit logs matching filters
        """
        query = db.query(AuditLogDB)

        if action:
            query = query.filter(AuditLogDB.action == action)

        if table_name:
            query = query.filter(AuditLogDB.table_name == table_name)

        if user_id:
            query = query.filter(AuditLogDB.user_id == user_id)

        if start_date:
            query = query.filter(AuditLogDB.created_at >= start_date)

        if end_date:
            query = query.filter(AuditLogDB.created_at <= end_date)

        return query.count()


# Create a global instance
audit_crud = AuditCRUD()
