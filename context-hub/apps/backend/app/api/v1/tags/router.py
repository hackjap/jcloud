"""
API router for Tags management endpoints.

Provides REST API endpoints for retrieving available tags.
"""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.database import get_db

router = APIRouter()


@router.get("", response_model=list[str])
async def get_available_tags(db: Session = Depends(get_db)) -> list[str]:
    """
    Get all available tags from contexts.

    Returns a list of unique tags used across all contexts.
    Efficiently queries the database to extract unique tags without loading full context objects.
    """
    try:
        # Efficiently query for distinct tags directly from the database
        # This uses PostgreSQL JSON functions to extract tags from metadata
        query = text(
            """
            SELECT DISTINCT json_array_elements_text(
                COALESCE(metadata->'tags', '[]'::json)
            ) as tag
            FROM contexts 
            WHERE metadata->'tags' IS NOT NULL 
            AND json_array_length(COALESCE(metadata->'tags', '[]'::json)) > 0
        """
        )

        result = db.execute(query)
        all_tags = {row[0] for row in result if row[0]}

        return sorted(list(all_tags))
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to get available tags: {str(e)}",
        )
