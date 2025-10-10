"""
FastAPI router for Workspace management endpoints.

Provides RESTful API endpoints for workspace operations.
"""

import uuid
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.exceptions import NotFoundError, ValidationError
from app.models.context import Context
from app.models.project import Project
from app.models.workspace import Workspace, WorkspaceCreate, WorkspaceUpdate
from app.models.workspace_mapping import BulkWorkspaceMapping
from app.services.workspace_aware_service import (
    workspace_context_service,
    workspace_project_service,
    workspace_stats_service,
)
from app.services.workspace_service import workspace_service

router = APIRouter()


@router.post("", response_model=Workspace, status_code=status.HTTP_201_CREATED)
def create_workspace(workspace_data: WorkspaceCreate, db: Session = Depends(get_db)):
    """Create a new workspace."""
    try:
        return workspace_service.create_workspace(db, workspace_data)
    except ValidationError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("", response_model=dict[str, Any])
def list_workspaces(
    skip: int = Query(0, ge=0, description="Number of records to skip"),
    limit: int = Query(20, ge=1, le=100, description="Maximum number of records"),
    status: str | None = Query(None, description="Filter by workspace status"),
    search: str | None = Query(None, description="Search query for name/description"),
    db: Session = Depends(get_db),
):
    """List workspaces with optional filtering and search."""
    if search:
        workspaces, total_count = workspace_service.search_workspaces(
            db, query=search, status=status, skip=skip, limit=limit
        )
    else:
        workspaces, total_count = workspace_service.list_workspaces(
            db, skip=skip, limit=limit, status=status
        )

    return {
        "workspaces": workspaces,
        "total": total_count,
        "skip": skip,
        "limit": limit,
    }


@router.get("/search", response_model=dict[str, Any])
def search_workspaces(
    query: str | None = Query(None, description="Search query"),
    status: str | None = Query(None, description="Filter by status"),
    page: int = Query(1, ge=1, description="Page number"),
    size: int = Query(20, ge=1, le=100, description="Page size"),
    db: Session = Depends(get_db),
):
    """Search workspaces with pagination."""
    skip = (page - 1) * size

    workspaces, total_count = workspace_service.search_workspaces(
        db, query=query, status=status, skip=skip, limit=size
    )

    return {
        "workspaces": workspaces,
        "total": total_count,
        "page": page,
        "size": size,
        "has_next": total_count > page * size,
    }


@router.get("/stats", response_model=dict[str, Any])
def get_all_workspaces_stats(db: Session = Depends(get_db)):
    """Get statistics for all workspaces."""
    try:
        workspaces, _ = workspace_service.list_workspaces(db, skip=0, limit=1000)
        stats = {}

        for workspace in workspaces:
            workspace_stats = workspace_stats_service.get_workspace_overview(
                db, workspace.id
            )
            stats[str(workspace.id)] = {
                "workspace_id": workspace.id,
                "workspace_name": workspace.name,
                "project_count": workspace_stats["totals"]["projects"],
                "context_count": workspace_stats["totals"]["contexts"],
            }

        return {"stats": stats, "total_workspaces": len(workspaces)}
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)
        )


@router.get("/{workspace_id}", response_model=Workspace)
def get_workspace(workspace_id: uuid.UUID, db: Session = Depends(get_db)):
    """Get workspace by ID."""
    try:
        return workspace_service.get_workspace(db, workspace_id)
    except NotFoundError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))


@router.get("/name/{workspace_name}", response_model=Workspace)
def get_workspace_by_name(workspace_name: str, db: Session = Depends(get_db)):
    """Get workspace by name."""
    try:
        return workspace_service.get_workspace_by_name(db, workspace_name)
    except NotFoundError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))


@router.put("/{workspace_id}", response_model=Workspace)
def update_workspace(
    workspace_id: uuid.UUID,
    workspace_update: WorkspaceUpdate,
    db: Session = Depends(get_db),
):
    """Update workspace."""
    try:
        return workspace_service.update_workspace(db, workspace_id, workspace_update)
    except NotFoundError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
    except ValidationError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.delete("/{workspace_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_workspace(workspace_id: uuid.UUID, db: Session = Depends(get_db)):
    """Delete workspace."""
    try:
        workspace_service.delete_workspace(db, workspace_id)
    except NotFoundError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
    except ValidationError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("/{workspace_id}/stats", response_model=dict[str, Any])
def get_workspace_stats(workspace_id: uuid.UUID, db: Session = Depends(get_db)):
    """Get workspace statistics."""
    try:
        # Ensure workspace exists to align with API contract (404 if not found)
        workspace_service.get_workspace(db, workspace_id)
        return workspace_stats_service.get_workspace_overview(db, workspace_id)
    except NotFoundError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))


# ========================================
# Workspace-Project Mapping Endpoints
# ========================================


@router.post("/{workspace_id}/projects/bulk", response_model=dict[str, Any])
def bulk_add_projects_to_workspace(
    workspace_id: uuid.UUID,
    bulk_data: BulkWorkspaceMapping | None = None,
    db: Session = Depends(get_db),
):
    """Add multiple projects to a workspace."""
    try:
        item_ids = bulk_data.item_ids if bulk_data else []
        count = workspace_project_service.bulk_add_projects_to_workspace(
            db,
            workspace_id=workspace_id,
            project_ids=item_ids,
        )
        return {
            "message": f"Added {count} projects to workspace",
            "workspace_id": workspace_id,
            "added_count": count,
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)
        )


# ========================================
# Workspace-Context Mapping Endpoints
# ========================================


@router.get("/{workspace_id}/projects", response_model=list[Project])
def get_workspace_projects(
    workspace_id: uuid.UUID,
    skip: int = Query(0, ge=0, description="Number of records to skip"),
    limit: int = Query(20, ge=1, le=100, description="Maximum number of records"),
    sort_by: str = Query("created_at", description="Field to sort by"),
    sort_order: str = Query("desc", description="Sort order (asc/desc)"),
    db: Session = Depends(get_db),
):
    """Get all projects in a workspace with sorting."""
    try:
        projects, _ = workspace_project_service.get_projects_in_workspace(
            db,
            workspace_id=workspace_id,
            skip=skip,
            limit=limit,
            sort_by=sort_by,
            sort_order=sort_order,
        )
        return projects
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)
        )


@router.get("/{workspace_id}/project_id/{project_name}", response_model=dict[str, str])
def get_project_id_by_name_in_workspace(
    workspace_id: uuid.UUID, project_name: str, db: Session = Depends(get_db)
):
    """워크스페이스 내에서 프로젝트 이름으로 프로젝트 ID 조회"""
    try:
        project = workspace_service.get_project_by_name_in_workspace(
            db, workspace_id=workspace_id, project_name=project_name
        )
        return {"project_id": str(project.id), "name": project.name}
    except NotFoundError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)
        )


@router.get("/{workspace_id}/projects/context-counts", response_model=dict[str, int])
def get_workspace_project_context_counts(
    workspace_id: uuid.UUID,
    sort_by: str = Query("created_at", description="Field to sort by"),
    sort_order: str = Query("desc", description="Sort order (asc/desc)"),
    db: Session = Depends(get_db),
):
    """Get context counts for all projects in a workspace with sorting."""
    try:
        # Ensure workspace exists to align with API contract (404 if not found)
        workspace_service.get_workspace(db, workspace_id)

        # Get all projects in workspace with sorting
        projects, _ = workspace_project_service.get_projects_in_workspace(
            db,
            workspace_id=workspace_id,
            skip=0,
            limit=1000,
            sort_by=sort_by,
            sort_order=sort_order,
        )

        # Get context counts for all projects in a single optimized query (eliminates N+1 problem)
        context_counts_dict = (
            workspace_context_service.get_context_counts_for_projects_in_workspace(
                db, workspace_id=workspace_id
            )
        )

        # Convert UUID keys to string format to match API contract and ensure all projects are represented
        context_counts = {}
        for project in projects:
            # Use batch result if available, otherwise default to 0 (project has no contexts in workspace)
            count = context_counts_dict.get(project.id, 0)
            context_counts[str(project.id)] = count

        return context_counts
    except NotFoundError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)
        )


@router.get("/{workspace_id}/tags", response_model=list[str])
def get_workspace_tags(workspace_id: uuid.UUID, db: Session = Depends(get_db)):
    """Get distinct tags for contexts in the given workspace."""
    try:
        # Ensure workspace exists to align with API contract
        workspace_service.get_workspace(db, workspace_id)
        tags = workspace_context_service.get_workspace_tags(
            db, workspace_id=workspace_id
        )
        return tags
    except NotFoundError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)
        )


@router.post(
    "/{workspace_id}/projects/{project_id}", status_code=status.HTTP_201_CREATED
)
def add_project_to_workspace(
    workspace_id: uuid.UUID, project_id: uuid.UUID, db: Session = Depends(get_db)
):
    """Add a project to a workspace."""
    try:
        # Ensure workspace exists to avoid FK violations surfacing as 500
        workspace_service.get_workspace(db, workspace_id)
        result = workspace_project_service.add_project_to_workspace(
            db, workspace_id=workspace_id, project_id=project_id
        )
        return {"message": "Project added to workspace successfully", "success": result}
    except (NotFoundError, ValidationError) as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
    except Exception as e:
        # Normalize common DB integrity issues to 400 with readable details
        try:
            from sqlalchemy.exc import IntegrityError

            if isinstance(e, IntegrityError):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Integrity error: {str(e.orig) if getattr(e, 'orig', None) else str(e)}",
                )
        except Exception:
            pass
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)
        )


@router.delete(
    "/{workspace_id}/projects/{project_id}", status_code=status.HTTP_204_NO_CONTENT
)
def remove_project_from_workspace(
    workspace_id: uuid.UUID, project_id: uuid.UUID, db: Session = Depends(get_db)
):
    """Remove a project from a workspace."""
    result = workspace_project_service.remove_project_from_workspace(
        db, workspace_id=workspace_id, project_id=project_id
    )
    if not result:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found in workspace",
        )


@router.get("/{workspace_id}/contexts", response_model=list[Context])
def get_workspace_contexts(
    workspace_id: uuid.UUID,
    skip: int = Query(0, ge=0, description="Number of records to skip"),
    limit: int = Query(20, ge=1, le=100, description="Maximum number of records"),
    db: Session = Depends(get_db),
):
    """Get all contexts in a workspace."""
    try:
        contexts, _ = workspace_context_service.get_contexts_in_workspace(
            db, workspace_id=workspace_id, skip=skip, limit=limit
        )
        return contexts
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)
        )


@router.get(
    "/{workspace_id}/projects/{project_id}/contexts", response_model=list[Context]
)
def get_workspace_project_contexts(
    workspace_id: uuid.UUID,
    project_id: uuid.UUID,
    skip: int = Query(0, ge=0, description="Number of records to skip"),
    limit: int = Query(20, ge=1, le=100, description="Maximum number of records"),
    sort_by: str | None = Query(
        None, description="Sort by Context field (e.g., 'updated_at')"
    ),
    sort_order: str = Query("desc", description="Sort order (asc|desc)"),
    db: Session = Depends(get_db),
):
    """Get contexts that belong to both the workspace and the project (intersection)."""
    try:
        # Ensure workspace exists to align with API contract (404 if not found)
        workspace_service.get_workspace(db, workspace_id)
        from app.services.project_service import project_service

        project_service.get_project(db, project_id=project_id)

        contexts, _ = workspace_context_service.get_contexts_for_project_in_workspace(
            db,
            workspace_id=workspace_id,
            project_id=project_id,
            skip=skip,
            limit=limit,
            sort_by=sort_by,
            sort_order=sort_order,
        )
        return contexts
    except NotFoundError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)
        )


@router.get(
    "/{workspace_id}/projects/{project_id}/contexts/count",
    response_model=dict[str, int],
)
def get_workspace_project_context_count(
    workspace_id: uuid.UUID, project_id: uuid.UUID, db: Session = Depends(get_db)
):
    """Get total count for contexts in the (workspace ∩ project) set."""
    try:
        workspace_service.get_workspace(db, workspace_id)
        from app.services.project_service import project_service

        project_service.get_project(db, project_id=project_id)
        count = workspace_context_service.get_context_count_for_project_in_workspace(
            db, workspace_id=workspace_id, project_id=project_id
        )
        return {"count": count}
    except NotFoundError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)
        )


@router.post("/{workspace_id}/contexts/bulk", response_model=dict[str, Any])
def bulk_add_contexts_to_workspace(
    workspace_id: uuid.UUID,
    bulk_data: BulkWorkspaceMapping | None = None,
    db: Session = Depends(get_db),
):
    """Add multiple contexts to a workspace."""
    try:
        item_ids = bulk_data.item_ids if bulk_data else []
        count = workspace_context_service.bulk_add_contexts_to_workspace(
            db,
            workspace_id=workspace_id,
            context_ids=item_ids,
        )
        return {
            "message": f"Added {count} contexts to workspace",
            "workspace_id": workspace_id,
            "added_count": count,
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)
        )


@router.post(
    "/{workspace_id}/contexts/{context_id}", status_code=status.HTTP_201_CREATED
)
def add_context_to_workspace(
    workspace_id: uuid.UUID, context_id: uuid.UUID, db: Session = Depends(get_db)
):
    """Add a context to a workspace."""
    try:
        # Ensure workspace exists to avoid FK violations surfacing as 500
        workspace_service.get_workspace(db, workspace_id)
        result = workspace_context_service.add_context_to_workspace(
            db, workspace_id=workspace_id, context_id=context_id
        )
        return {"message": "Context added to workspace successfully", "success": result}
    except (NotFoundError, ValidationError) as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
    except Exception as e:
        try:
            from sqlalchemy.exc import IntegrityError

            if isinstance(e, IntegrityError):
                # FK/PK constraint issues (e.g., workspace/context not found or duplicate)
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Integrity error: {str(e.orig) if getattr(e, 'orig', None) else str(e)}",
                )
        except Exception:
            pass
        # Fallback to 500 for unknown errors
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)
        )


@router.delete(
    "/{workspace_id}/contexts/{context_id}", status_code=status.HTTP_204_NO_CONTENT
)
def remove_context_from_workspace(
    workspace_id: uuid.UUID, context_id: uuid.UUID, db: Session = Depends(get_db)
):
    """Remove a context from a workspace."""
    result = workspace_context_service.remove_context_from_workspace(
        db, workspace_id=workspace_id, context_id=context_id
    )
    if not result:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Context not found in workspace",
        )
