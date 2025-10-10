"""
CRUD operations for Context model.

Provides database operations for creating, reading, updating, and deleting contexts.
"""

from uuid import UUID

from sqlalchemy import String, or_
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session
from sqlalchemy.orm.attributes import flag_modified

from app.core.exceptions import (
    ContextNotFoundError,
    ContextValidationError,
    DatabaseError,
)
from app.models.context import ContextCreate, ContextUpdate
from app.models.context_db import ContextDB, ContextTypeEnum
from app.models.workspace_context_db import WorkspaceContextDB


class ContextCRUD:
    """CRUD operations for Context model."""

    def _calculate_tokens(self, content: str | dict) -> int:
        """Calculate token count for content."""
        # Handle None case first
        if content is None:
            return 0

        if isinstance(content, dict):
            # If content is an empty dict, return 0
            if not content:
                return 0
            # If content is a dict with 'text' field, use that
            if "text" in content and isinstance(content["text"], str):
                text = content["text"]
            else:
                # Convert dict to JSON string
                text = str(content)
        else:
            text = str(content)

        if not text or not isinstance(text, str):
            return 0

        # Use the same token calculation logic as frontend
        words = text.strip().split()
        filtered_words = [word for word in words if word.strip()]
        return max(len(filtered_words), len(text) // 4)

    def create(
        self, db: Session, *, obj_in: ContextCreate, skip_duplicate_check: bool = False
    ) -> ContextDB:
        """
        Create a new context.

        Args:
            db: Database session
            obj_in: Context creation data

        Returns:
            ContextDB: Created context instance

        Raises:
            ContextValidationError: If context type is invalid or duplicate exists
            DatabaseError: If database operation fails
        """
        try:
            # Validate context type
            if obj_in.context_type not in [e.value for e in ContextTypeEnum]:
                raise ContextValidationError(
                    f"Invalid context type: {obj_in.context_type}. "
                    f"Must be one of: {[e.value for e in ContextTypeEnum]}"
                )

            # Check for duplicate name + version combination (전역 검사, skip 가능)
            if not skip_duplicate_check and obj_in.context_type == "document":
                existing_context = (
                    db.query(ContextDB)
                    .filter(
                        ContextDB.name == obj_in.name,
                        ContextDB.version == obj_in.version,
                        ContextDB.context_type == "document",
                        ContextDB.is_active,
                    )
                    .first()
                )

                if existing_context:
                    raise ContextValidationError(
                        f"Context with name '{obj_in.name}' and version '{obj_in.version}' already exists"
                    )

            # Calculate token count
            token_count = self._calculate_tokens(obj_in.content)

            db_obj = ContextDB(
                name=obj_in.name,
                description=obj_in.description,
                context_type=obj_in.context_type,  # Use string value directly
                content=obj_in.content,
                document_ids=obj_in.document_ids,
                session_id=obj_in.session_id,
                user_id=obj_in.user_id,
                version=obj_in.version,
                is_active=obj_in.is_active,
                context_metadata=obj_in.metadata,
                token_count=token_count,
                created_by=obj_in.created_by,
                embedding_status="processing",
                embedding_error=None,
                last_embedded_at=None,
                embedding_attempts=0,
            )
            db.add(db_obj)
            db.commit()
            db.refresh(db_obj)
            return db_obj
        except ContextValidationError:
            db.rollback()
            raise
        except SQLAlchemyError as e:
            db.rollback()
            raise DatabaseError(f"Failed to create context: {str(e)}")
        except Exception as e:
            db.rollback()
            raise DatabaseError(f"Unexpected error creating context: {str(e)}")

    def get(self, db: Session, id: UUID) -> ContextDB | None:
        """
        Get context by ID.

        Args:
            db: Database session
            id: Context ID

        Returns:
            Optional[ContextDB]: Context instance if found
        """
        return db.query(ContextDB).filter(ContextDB.id == id).first()

    def get_multi_with_filters(
        self,
        db: Session,
        *,
        skip: int = 0,
        limit: int = 100,
        context_type: str | None = None,
        session_id: str | None = None,
        user_id: UUID | None = None,
        is_active: bool | None = None,
        document_ids: list[UUID] | None = None,
        tags: list[str] | None = None,
        version: str | None = None,
        team: str | None = None,
    ) -> tuple[list[ContextDB], int, bool]:
        """
        Get multiple contexts with advanced filtering.

        Args:
            db: Database session
            skip: Number of records to skip
            limit: Maximum number of records to return
            context_type: Filter by context type
            session_id: Filter by session ID
            user_id: Filter by user ID
            is_active: Filter by active status
            document_ids: Filter by document IDs
            tags: Filter by tags (list of tag strings)
            version: Filter by version
            team: Filter by team

        Returns:
            Tuple of (contexts, total_count, has_next)
        """
        query = db.query(ContextDB)

        # Apply basic filters
        if context_type:
            query = query.filter(ContextDB.context_type == context_type)
        if session_id:
            query = query.filter(ContextDB.session_id == session_id)
        if user_id:
            query = query.filter(ContextDB.user_id == user_id)
        if is_active is not None:
            query = query.filter(ContextDB.is_active == is_active)
        if document_ids:
            query = query.filter(ContextDB.document_ids.overlap(document_ids))

        # Apply metadata filters
        if tags:
            # Filter by tags in metadata - check if any of the specified tags exist
            tag_conditions = []
            for tag in tags:
                # Use JSON containment operator to check if tag exists in tags array
                tag_conditions.append(
                    ContextDB.context_metadata["tags"].cast(String).contains(f'"{tag}"')
                )
            if tag_conditions:
                query = query.filter(or_(*tag_conditions))

        if version:
            # Filter by version in content or metadata
            query = query.filter(
                or_(
                    ContextDB.content["version"].astext == version,
                    ContextDB.context_metadata["version"].astext == version,
                )
            )

        if team:
            # Filter by team in content or metadata
            query = query.filter(
                or_(
                    ContextDB.content["team"].astext == team,
                    ContextDB.context_metadata["team"].astext == team,
                )
            )

        # Get total count
        total = query.count()

        # Apply sorting (most recently updated first)
        query = query.order_by(ContextDB.updated_at.desc())

        # Apply pagination
        contexts = query.offset(skip).limit(limit).all()

        # Check if there are more results
        has_next = skip + limit < total

        return contexts, total, has_next

    def get_multi(
        self,
        db: Session,
        *,
        skip: int = 0,
        limit: int = 100,
        context_type: str | None = None,
        session_id: str | None = None,
        user_id: UUID | None = None,
        is_active: bool | None = None,
        document_ids: list[UUID] | None = None,
    ) -> list[ContextDB]:
        """
        Get multiple contexts with filters.

        Args:
            db: Database session
            skip: Number of records to skip
            limit: Maximum number of records to return
            context_type: Filter by context type
            session_id: Filter by session ID
            user_id: Filter by user ID
            is_active: Filter by active status
            document_ids: Filter by document IDs

        Returns:
            List[ContextDB]: List of context instances
        """
        query = db.query(ContextDB)

        if context_type:
            query = query.filter(ContextDB.context_type == context_type)

        if session_id:
            query = query.filter(ContextDB.session_id == session_id)

        if user_id:
            query = query.filter(ContextDB.user_id == user_id)

        if is_active is not None:
            query = query.filter(ContextDB.is_active == is_active)

        if document_ids:
            # Filter contexts that contain any of the specified document IDs
            query = query.filter(ContextDB.document_ids.overlap(document_ids))

        return query.offset(skip).limit(limit).all()

    def search(
        self,
        db: Session,
        *,
        query_text: str,
        skip: int = 0,
        limit: int = 100,
        context_type: str | None = None,
        is_active: bool | None = None,
    ) -> list[ContextDB]:
        """
        Search contexts by text.

        Args:
            db: Database session
            query_text: Search query text
            skip: Number of records to skip
            limit: Maximum number of records to return
            context_type: Filter by context type
            is_active: Filter by active status

        Returns:
            List[ContextDB]: List of matching context instances
        """
        query = db.query(ContextDB)

        # Search in name and description
        search_filter = or_(
            ContextDB.name.ilike(f"%{query_text}%"),
            ContextDB.description.ilike(f"%{query_text}%"),
        )
        query = query.filter(search_filter)

        if context_type:
            query = query.filter(ContextDB.context_type == context_type)

        if is_active is not None:
            query = query.filter(ContextDB.is_active == is_active)

        return query.offset(skip).limit(limit).all()

    def update(
        self, db: Session, *, db_obj: ContextDB, obj_in: ContextUpdate
    ) -> ContextDB:
        """
        Update an existing context.

        Args:
            db: Database session
            db_obj: Existing context instance
            obj_in: Update data

        Returns:
            ContextDB: Updated context instance
        """
        # Get only set fields for partial updates
        update_data = obj_in.model_dump(exclude_unset=True)

        # Validate context_type if provided
        if "context_type" in update_data and update_data["context_type"] is not None:
            if update_data["context_type"] not in [e.value for e in ContextTypeEnum]:
                raise ContextValidationError(
                    f"Invalid context type: {update_data['context_type']}. "
                    f"Must be one of: {[e.value for e in ContextTypeEnum]}"
                )

        # Recalculate token count if content is being updated
        if "content" in update_data and update_data["content"] is not None:
            update_data["token_count"] = self._calculate_tokens(update_data["content"])

        # Handle metadata update - replace completely for tags, merge for other fields
        if "metadata" in update_data and update_data["metadata"] is not None:
            existing_metadata = db_obj.context_metadata or {}
            new_metadata = update_data["metadata"]

            if isinstance(new_metadata, dict):
                # For tags, use complete replacement
                if "tags" in new_metadata:
                    existing_metadata["tags"] = new_metadata["tags"]

                # For other metadata fields, merge as before
                other_fields = {k: v for k, v in new_metadata.items() if k != "tags"}
                existing_metadata.update(other_fields)

                update_data["metadata"] = existing_metadata

            # Also update the field name to match the database column
            update_data["context_metadata"] = update_data.pop("metadata")

        # Update all fields
        for field, value in update_data.items():
            setattr(db_obj, field, value)

        # SQLAlchemy JSON 필드 변경사항을 명시적으로 표시
        if "context_metadata" in update_data:
            flag_modified(db_obj, "context_metadata")

        db.add(db_obj)
        db.commit()
        db.refresh(db_obj)

        return db_obj

    def set_embedding_status(
        self,
        db: Session,
        *,
        id: UUID,
        status: str,
        error: str | None = None,
        last_embedded_at=None,
        increment_attempts: bool = False,
    ) -> ContextDB:
        """Update embedding status fields for a context in a single transaction."""
        obj = db.query(ContextDB).filter(ContextDB.id == id).first()
        if not obj:
            raise ContextNotFoundError(str(id))
        obj.embedding_status = status
        obj.embedding_error = error
        if last_embedded_at is not None:
            obj.last_embedded_at = last_embedded_at
        if increment_attempts:
            obj.embedding_attempts = (obj.embedding_attempts or 0) + 1
        db.add(obj)
        db.commit()
        db.refresh(obj)
        return obj

    def delete(self, db: Session, *, id: UUID) -> ContextDB:
        """
        Delete a context.

        Args:
            db: Database session
            id: Context ID

        Returns:
            ContextDB: Deleted context instance

        Raises:
            ContextNotFoundError: If context not found
            DatabaseError: If database operation fails
        """
        try:
            obj = db.query(ContextDB).filter(ContextDB.id == id).first()
            if not obj:
                raise ContextNotFoundError(str(id))

            db.delete(obj)
            db.commit()
            return obj
        except ContextNotFoundError:
            raise
        except SQLAlchemyError as e:
            db.rollback()
            raise DatabaseError(f"Failed to delete context: {str(e)}")
        except Exception as e:
            db.rollback()
            raise DatabaseError(f"Unexpected error deleting context: {str(e)}")

    def count(
        self,
        db: Session,
        *,
        context_type: str | None = None,
        is_active: bool | None = None,
    ) -> int:
        """
        Count contexts with filters.

        Args:
            db: Database session
            context_type: Filter by context type
            is_active: Filter by active status

        Returns:
            int: Number of contexts matching filters
        """
        query = db.query(ContextDB)

        if context_type:
            query = query.filter(ContextDB.context_type == context_type)

        if is_active is not None:
            query = query.filter(ContextDB.is_active == is_active)

        return query.count()

    def get_by_name_in_workspace(
        self, db: Session, *, name: str, workspace_id: UUID
    ) -> ContextDB | None:
        """워크스페이스 내에서 컨텍스트명으로 검색"""
        return (
            db.query(ContextDB)
            .join(WorkspaceContextDB)
            .filter(
                ContextDB.name == name, WorkspaceContextDB.workspace_id == workspace_id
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
        context_type: str | None = None,
        is_active: bool | None = None,
    ) -> list[ContextDB]:
        """워크스페이스별 컨텍스트 목록 조회"""
        query = (
            db.query(ContextDB)
            .join(WorkspaceContextDB)
            .filter(WorkspaceContextDB.workspace_id == workspace_id)
        )

        if context_type:
            query = query.filter(ContextDB.context_type == context_type)
        if is_active is not None:
            query = query.filter(ContextDB.is_active == is_active)

        return query.offset(skip).limit(limit).all()

    def search_in_workspace(
        self,
        db: Session,
        *,
        workspace_id: UUID,
        query_text: str,
        skip: int = 0,
        limit: int = 100,
        context_type: str | None = None,
        is_active: bool | None = None,
    ) -> list[ContextDB]:
        """워크스페이스 내에서 컨텍스트 검색"""
        query = (
            db.query(ContextDB)
            .join(WorkspaceContextDB)
            .filter(WorkspaceContextDB.workspace_id == workspace_id)
        )

        # 이름과 설명에서 검색
        search_filter = or_(
            ContextDB.name.ilike(f"%{query_text}%"),
            ContextDB.description.ilike(f"%{query_text}%"),
        )
        query = query.filter(search_filter)

        if context_type:
            query = query.filter(ContextDB.context_type == context_type)
        if is_active is not None:
            query = query.filter(ContextDB.is_active == is_active)

        return query.offset(skip).limit(limit).all()


# Create a global instance
context_crud = ContextCRUD()
