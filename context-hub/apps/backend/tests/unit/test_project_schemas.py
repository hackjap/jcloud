"""
Unit tests for Project and ProjectContext Pydantic schemas.

Validates:
- Serialization and deserialization of project models.
- Validation rules (e.g., field lengths, enums).
- Type safety and data integrity.
"""

import uuid
from datetime import datetime

import pytest
from pydantic import ValidationError

from app.models.project import (
    Project,
    ProjectCreate,
    ProjectStatusEnum,
    ProjectUpdate,
)
from app.models.project_context import ProjectContext, ProjectContextCreate


# Tests for Project Schemas
# -------------------------

def test_project_create_success():
    """Test successful creation of a ProjectCreate model."""
    data = {
        "name": "New Awesome Project",
        "description": "This is a description.",
        "status": "active",
        "tags": ["web", "api"],
        "metadata": {"owner": "dev_team_a"}
    }
    project = ProjectCreate(**data)
    assert project.name == data["name"]
    assert project.status == ProjectStatusEnum.ACTIVE
    assert project.tags == data["tags"]


def test_project_create_invalid_name():
    """Test ValidationError when creating a project with a name that is too long."""
    with pytest.raises(ValidationError):
        ProjectCreate(name="a" * 51) # max_length is 50

def test_project_create_invalid_status():
    """Test ValidationError for an invalid status enum value."""
    with pytest.raises(ValidationError):
        ProjectCreate(name="Test Project", status="invalid_status")

def test_project_update_partial_data():
    """Test successful creation of a ProjectUpdate model with partial data."""
    data = {"name": "Updated Project Name"}
    project_update = ProjectUpdate(**data)
    assert project_update.name == data["name"]
    assert project_update.description is None


def test_project_model_serialization():
    """Test serialization of the Project model (from_attributes=True)."""
    now = datetime.now()
    project_id = uuid.uuid4()

    class MockDBProject:
        id = project_id
        name = "DB Project"
        description = "From DB"
        status = "completed"
        tags = ["db", "test"]
        metadata = {}
        created_at = now
        updated_at = now

    project = Project.model_validate(MockDBProject())
    assert project.id == project_id
    assert project.name == "DB Project"
    assert project.status == ProjectStatusEnum.COMPLETED
    assert project.created_at == now


# Tests for ProjectContext Schemas
# --------------------------------

def test_project_context_create_success():
    """Test successful creation of a ProjectContextCreate model."""
    data = {"project_id": uuid.uuid4(), "context_id": uuid.uuid4()}
    link = ProjectContextCreate(**data)
    assert link.project_id == data["project_id"]
    assert link.context_id == data["context_id"]

def test_project_context_invalid_uuid():
    """Test ValidationError for invalid UUID format."""
    with pytest.raises(ValidationError):
        ProjectContextCreate(project_id="not-a-uuid", context_id=uuid.uuid4())

def test_project_context_serialization():
    """Test serialization of the ProjectContext model."""
    now = datetime.now()
    project_id = uuid.uuid4()
    context_id = uuid.uuid4()

    class MockDBLink:
        def __init__(self, project_id, context_id, created_at):
            self.project_id = project_id
            self.context_id = context_id
            self.created_at = created_at

    mock_db_link = MockDBLink(project_id, context_id, now)
    link = ProjectContext.model_validate(mock_db_link)
    assert link.project_id == project_id
    assert link.context_id == context_id
    assert link.created_at == now
