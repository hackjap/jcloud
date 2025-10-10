"""
Unit tests for the ProjectService.
"""

import uuid
from unittest.mock import patch, MagicMock

import pytest
from sqlalchemy.orm import Session

from app.core.exceptions import NotFoundError
from app.models.project import ProjectCreate, ProjectUpdate
from app.models.project_db import ProjectDB
from app.services.project_service import project_service


@pytest.fixture
def mock_db_session():
    """Provides a mock SQLAlchemy Session."""
    return MagicMock(spec=Session)


@patch('app.services.project_service.project_crud')
def test_get_project_success(mock_crud, mock_db_session):
    """Test successful retrieval of a project."""
    project_id = uuid.uuid4()
    mock_crud.get.return_value = ProjectDB(id=project_id)
    
    result = project_service.get_project(db=mock_db_session, project_id=project_id)
    
    mock_crud.get.assert_called_once_with(mock_db_session, id=project_id)
    assert result.id == project_id


@patch('app.services.project_service.project_crud')
def test_get_project_not_found(mock_crud, mock_db_session):
    """Test NotFoundError when project does not exist."""
    project_id = uuid.uuid4()
    mock_crud.get.return_value = None
    
    with pytest.raises(NotFoundError):
        project_service.get_project(db=mock_db_session, project_id=project_id)
    mock_crud.get.assert_called_once_with(mock_db_session, id=project_id)


@patch('app.services.project_service.project_crud')
def test_create_project(mock_crud, mock_db_session):
    """Test project creation."""
    project_in = ProjectCreate(name="New Service Project")
    project_service.create_project(db=mock_db_session, obj_in=project_in)
    mock_crud.create.assert_called_once_with(mock_db_session, obj_in=project_in)


@patch('app.services.project_service.project_crud')
def test_update_project(mock_crud, mock_db_session):
    """Test project update."""
    project_id = uuid.uuid4()
    project_update = ProjectUpdate(name="Updated Name")
    mock_project_db = ProjectDB(id=project_id)
    mock_crud.get.return_value = mock_project_db
    
    project_service.update_project(db=mock_db_session, project_id=project_id, obj_in=project_update)
    
    mock_crud.get.assert_called_once_with(mock_db_session, id=project_id)
    mock_crud.update.assert_called_once()
    
    # Correctly access positional and keyword arguments from the mock call
    called_args, called_kwargs = mock_crud.update.call_args
    assert called_args[0] == mock_db_session
    assert called_kwargs['db_obj'].id == project_id
    assert called_kwargs['obj_in'] == project_update


@patch('app.services.project_service.pc_crud')
@patch('app.services.project_service.project_crud')
def test_add_context_to_project(mock_project_crud, mock_pc_crud, mock_db_session):
    """Test adding a context to a project."""
    project_id = uuid.uuid4()
    context_id = uuid.uuid4()
    mock_project_db = ProjectDB(id=project_id)
    mock_project_crud.get.return_value = mock_project_db
    
    project_service.add_context_to_project(db=mock_db_session, project_id=project_id, context_id=context_id)
    
    mock_project_crud.get.assert_called_once_with(mock_db_session, id=project_id)
    mock_pc_crud.add_context_to_project.assert_called_once()


@patch('app.services.project_service.pc_crud')
def test_remove_context_from_project(mock_pc_crud, mock_db_session):
    """Test removing a context from a project."""
    project_id = uuid.uuid4()
    context_id = uuid.uuid4()
    
    project_service.remove_context_from_project(db=mock_db_session, project_id=project_id, context_id=context_id)
    
    mock_pc_crud.remove_context_from_project.assert_called_once()
    
    # Correctly access positional and keyword arguments from the mock call
    called_args, called_kwargs = mock_pc_crud.remove_context_from_project.call_args
    assert called_args[0] == mock_db_session
    assert called_kwargs['project_id'] == project_id
    assert called_kwargs['context_id'] == context_id
