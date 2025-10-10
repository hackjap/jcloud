"""
Unit tests for Project and ProjectContext CRUD operations.
"""

import uuid
from unittest.mock import MagicMock

import pytest
from sqlalchemy.orm import Session

from app.crud.project import project as project_crud
from app.crud.project_context import project_context as pc_crud
from app.models.project import ProjectCreate
from app.models.project_context import ProjectContextCreate
from app.models.project_context_db import ProjectContextDB


@pytest.fixture
def mock_db_session():
    """Provides a mock SQLAlchemy Session."""
    return MagicMock(spec=Session)


# Tests for CRUDProject
# ---------------------

def test_create_project(mock_db_session):
    project_in = ProjectCreate(name="Test Project")
    project_crud.create(db=mock_db_session, obj_in=project_in)
    mock_db_session.add.assert_called_once()
    mock_db_session.commit.assert_called_once()
    mock_db_session.refresh.assert_called_once()

def test_get_project_by_name(mock_db_session):
    mock_query = mock_db_session.query.return_value
    mock_filter = mock_query.filter.return_value
    project_crud.get_by_name(db=mock_db_session, name="Test Project")
    mock_filter.first.assert_called_once()


# Tests for CRUDProjectContext
# --------------------------

def test_add_context_to_project_success(mock_db_session):
    mock_db_session.query.return_value.filter_by.return_value.first.return_value = None
    link_in = ProjectContextCreate(
        project_id=uuid.uuid4(), context_id=uuid.uuid4()
    )
    pc_crud.add_context_to_project(db=mock_db_session, obj_in=link_in)
    mock_db_session.add.assert_called_once()
    mock_db_session.commit.assert_called_once()

def test_add_context_to_project_already_exists(mock_db_session):
    existing = ProjectContextDB()
    mock_db_session.query.return_value.filter_by.return_value.first.return_value = existing
    link_in = ProjectContextCreate(
        project_id=uuid.uuid4(), context_id=uuid.uuid4()
    )
    result = pc_crud.add_context_to_project(db=mock_db_session, obj_in=link_in)
    assert result is existing
    mock_db_session.add.assert_not_called()
    mock_db_session.commit.assert_not_called()

def test_remove_context_from_project_success(mock_db_session):
    mock_link = ProjectContextDB()
    mock_db_session.query.return_value.filter_by.return_value.first.return_value = mock_link
    pc_crud.remove_context_from_project(
        db=mock_db_session, project_id=uuid.uuid4(), context_id=uuid.uuid4()
    )
    mock_db_session.delete.assert_called_with(mock_link)
    mock_db_session.commit.assert_called_once()

def test_remove_context_from_project_not_found(mock_db_session):
    mock_db_session.query.return_value.filter_by.return_value.first.return_value = None
    result = pc_crud.remove_context_from_project(
        db=mock_db_session, project_id=uuid.uuid4(), context_id=uuid.uuid4()
    )
    assert result is None
    mock_db_session.delete.assert_not_called()
    mock_db_session.commit.assert_not_called()
