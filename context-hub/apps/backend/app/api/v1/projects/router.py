"""
API router for Project management endpoints.
"""

from enum import Enum
from uuid import UUID

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.exception_handler import handle_exception
from app.core.exceptions import AlreadyExistsError, NotFoundError
from app.models.project import Project, ProjectCreate, ProjectUpdate
from app.services.project_service import project_service


class ProjectSortField(str, Enum):
    """Valid sort fields for projects."""

    CREATED_AT = "created_at"
    UPDATED_AT = "updated_at"
    NAME = "name"
    STATUS = "status"


class SortOrder(str, Enum):
    """Valid sort orders."""

    ASC = "asc"
    DESC = "desc"


router = APIRouter()


# @router.post("/", response_model=Project, status_code=status.HTTP_201_CREATED)
@router.post("", response_model=Project, status_code=status.HTTP_201_CREATED)
def create_project(
    *, db: Session = Depends(get_db), project_in: ProjectCreate
) -> Project:
    """Create a new project with workspace isolation support."""
    try:
        # Check if workspace_id is provided for workspace-scoped creation
        if project_in.workspace_id:
            # Use workspace-scoped creation
            project = project_service.create_project_in_workspace(
                db=db, obj_in=project_in, workspace_id=project_in.workspace_id
            )
        else:
            # Use global creation (existing behavior)
            project = project_service.create_project(db=db, obj_in=project_in)

        return project
    except AlreadyExistsError as e:
        raise handle_exception(e)


@router.get("", response_model=list[Project])
def get_all_projects(
    db: Session = Depends(get_db),
    sort_by: ProjectSortField = Query(
        ProjectSortField.CREATED_AT, description="Field to sort by"
    ),
    sort_order: SortOrder = Query(SortOrder.DESC, description="Sort order (asc/desc)"),
) -> list[Project]:
    """Retrieve all projects with sorting."""
    return project_service.get_all_projects(
        db=db, sort_by=sort_by.value, sort_order=sort_order.value
    )


@router.get("/context-counts", response_model=dict[str, int])
def get_all_project_context_counts(
    db: Session = Depends(get_db),
    sort_by: ProjectSortField = Query(
        ProjectSortField.CREATED_AT, description="Field to sort by"
    ),
    sort_order: SortOrder = Query(SortOrder.DESC, description="Sort order (asc/desc)"),
) -> dict[str, int]:
    """Get context counts for all projects in a single request with sorting."""
    return project_service.get_all_project_context_counts(
        db=db, sort_by=sort_by.value, sort_order=sort_order.value
    )


@router.get("/check-name", response_model=dict[str, bool])
def check_project_name_exists(
    name: str,
    workspace_id: UUID | None = Query(
        None, description="Workspace ID for scoped check"
    ),
    db: Session = Depends(get_db),
) -> dict[str, bool]:
    """Check if a project name already exists with workspace isolation support."""
    if workspace_id:
        # Check within workspace scope
        exists = project_service.check_project_name_exists_in_workspace(
            db=db, name=name, workspace_id=workspace_id
        )
    else:
        # Check globally (existing behavior)
        exists = project_service.check_project_name_exists(db=db, name=name)
    return {"exists": exists}


@router.get("/{project_id}", response_model=Project)
def get_project(project_id: UUID, db: Session = Depends(get_db)) -> Project:
    """Get a project by its ID."""
    try:
        return project_service.get_project(db=db, project_id=project_id)
    except NotFoundError as e:
        raise handle_exception(e)


@router.get("/{project_id}/contexts")
def get_contexts_for_project(project_id: UUID, db: Session = Depends(get_db)):
    """Retrieve all contexts associated with a specific project."""
    try:
        return project_service.get_contexts_for_project(db=db, project_id=project_id)
    except NotFoundError as e:
        raise handle_exception(e)


@router.get("/{project_id}/contexts/count")
def get_context_count_for_project(
    project_id: UUID, db: Session = Depends(get_db)
) -> dict[str, int]:
    """Get the count of contexts associated with a specific project."""
    try:
        count = project_service.get_context_count_for_project(
            db=db, project_id=project_id
        )
        return {"count": count}
    except NotFoundError as e:
        raise handle_exception(e)


@router.put("/{project_id}", response_model=Project)
def update_project(
    project_id: UUID, project_in: ProjectUpdate, db: Session = Depends(get_db)
) -> Project:
    """Update a project."""
    try:
        return project_service.update_project(
            db=db, project_id=project_id, obj_in=project_in
        )
    except NotFoundError as e:
        raise handle_exception(e)


@router.delete("/{project_id}", response_model=Project)
def delete_project(project_id: UUID, db: Session = Depends(get_db)) -> Project:
    """Delete a project."""
    try:
        return project_service.delete_project(db=db, project_id=project_id)
    except NotFoundError as e:
        raise handle_exception(e)


@router.post(
    "/{project_id}/contexts/{context_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def add_context_to_project(
    project_id: UUID, context_id: UUID, db: Session = Depends(get_db)
) -> None:
    """Associate a context with a project."""
    try:
        project_service.add_context_to_project(
            db=db, project_id=project_id, context_id=context_id
        )
    except (NotFoundError, AlreadyExistsError) as e:
        raise handle_exception(e)
    except Exception as e:
        raise handle_exception(
            e,
            default_status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            context={
                "operation": "add_context_to_project",
                "project_id": str(project_id),
                "context_id": str(context_id),
            },
        )


@router.delete(
    "/{project_id}/contexts/{context_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def remove_context_from_project(
    project_id: UUID, context_id: UUID, db: Session = Depends(get_db)
) -> None:
    """Disassociate a context from a project. Idempotent operation."""
    project_service.remove_context_from_project(
        db=db, project_id=project_id, context_id=context_id
    )
