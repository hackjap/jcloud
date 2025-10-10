"""백엔드 핵심 비즈니스 플로우 통합 테스트."""

from __future__ import annotations

import uuid

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.engine import Engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from sqlalchemy.types import JSON, TypeDecorator

from app.core.database import Base, get_db
from app.main import app

# 모델 임포트는 메타데이터에 테이블을 등록하기 위해 필요
from app.models import (  # noqa: F401
    context_db,
    project_context_db,
    project_db,
    workspace_context_db,
    workspace_db,
    workspace_project_db,
)
from app.models.context_db import ContextDB
from app.models.project_db import ProjectDB


class SQLiteArray(TypeDecorator):
    """PostgreSQL ARRAY 컬럼을 SQLite JSON 컬럼으로 에뮬레이트."""

    impl = JSON
    cache_ok = True

    def process_bind_param(self, value, dialect):  # type: ignore[override]
        return value or []

    def process_result_value(self, value, dialect):  # type: ignore[override]
        return value or []


@pytest.fixture(scope="session")
def sqlite_engine() -> Engine:
    """통합 테스트 전용 SQLite 엔진을 구성한다."""
    engine = create_engine(
        "sqlite+pysqlite:///:memory:",
        future=True,
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    # ARRAY 타입을 JSON 기반 커스텀 타입으로 변환해 SQLite에서도 동작하도록 조정
    original_document_ids = ContextDB.__table__.columns["document_ids"].type
    original_tags = ProjectDB.__table__.columns["tags"].type
    ContextDB.__table__.columns["document_ids"].type = SQLiteArray()  # type: ignore[assignment]
    ProjectDB.__table__.columns["tags"].type = SQLiteArray()  # type: ignore[assignment]

    Base.metadata.create_all(engine)

    yield engine

    Base.metadata.drop_all(engine)
    # 원본 타입 복구 (다른 테스트에 영향이 없도록 방지)
    ContextDB.__table__.columns["document_ids"].type = original_document_ids
    ProjectDB.__table__.columns["tags"].type = original_tags
    engine.dispose()


@pytest.fixture()
def db_session(sqlite_engine):
    connection = sqlite_engine.connect()
    transaction = connection.begin()
    TestingSessionLocal = sessionmaker(bind=connection, autoflush=False, autocommit=False)
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()
        transaction.rollback()
        connection.close()


@pytest.fixture()
def client(db_session):
    def override_get_db():
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


def _create_workspace(client: TestClient, **overrides) -> dict:
    payload = {
        "name": f"Workspace-{uuid.uuid4().hex[:8]}",
        "description": "Integration workspace",
        "status": "active",
    }
    payload.update(overrides)
    response = client.post("/api/v1/workspaces", json=payload)
    assert response.status_code == 201
    return response.json()


def _create_context(client: TestClient, workspace_id: str, **overrides) -> dict:
    payload = {
        "name": f"Context-{uuid.uuid4().hex[:6]}",
        "description": "Integration context",
        "context_type": "document",
        "content": {"text": "Integration test content"},
        "metadata": {"source": "pytest"},
        "workspace_id": workspace_id,
    }
    payload.update(overrides)
    response = client.post("/api/v1/contexts", json=payload)
    assert response.status_code == 201
    return response.json()


def _create_project(client: TestClient, workspace_id: str, **overrides) -> dict:
    payload = {
        "name": f"Project-{uuid.uuid4().hex[:6]}",
        "description": "Integration project",
        "status": "active",
        "workspace_id": workspace_id,
    }
    payload.update(overrides)
    response = client.post("/api/v1/projects", json=payload)
    assert response.status_code == 201
    return response.json()


def test_create_context_in_workspace_flow(client: TestClient):
    """워크스페이스 → 컨텍스트 생성까지 실제 DB를 거치는 기본 플로우 검증."""
    workspace = _create_workspace(client)
    context = _create_context(client, workspace_id=workspace["id"], name="Integration Context")

    list_res = client.get(f"/api/v1/workspaces/{workspace['id']}/contexts")
    assert list_res.status_code == 200
    contexts = list_res.json()
    assert len(contexts) == 1
    assert contexts[0]["id"] == context["id"]
    assert contexts[0]["name"] == "Integration Context"
    assert contexts[0]["token_count"] >= 0


def test_project_context_mapping_via_api(client: TestClient):
    """프로젝트 생성 및 컨텍스트 매핑이 실제 DB에 반영되는지 검증."""
    workspace = _create_workspace(client)
    context = _create_context(client, workspace_id=workspace["id"], name="Project Context")
    project = _create_project(client, workspace_id=workspace["id"], name="Linked Project")

    link_res = client.post(f"/api/v1/projects/{project['id']}/contexts/{context['id']}")
    assert link_res.status_code == 204

    project_lookup = client.get(f"/api/v1/contexts/{context['id']}/project")
    assert project_lookup.status_code == 200
    linked_project = project_lookup.json()
    assert linked_project["id"] == project["id"]
    assert linked_project["name"] == "Linked Project"

    workspace_project_contexts = client.get(
        f"/api/v1/workspaces/{workspace['id']}/projects/{project['id']}/contexts"
    )
    assert workspace_project_contexts.status_code == 200
    contexts = workspace_project_contexts.json()
    assert len(contexts) == 1
    assert contexts[0]["id"] == context["id"]


def test_context_detail_and_not_found(client: TestClient):
    """컨텍스트 상세 조회와 404 응답을 검증한다."""
    workspace = _create_workspace(client)
    context = _create_context(client, workspace_id=workspace["id"], name="Detail Context")

    detail_res = client.get(f"/api/v1/contexts/{context['id']}")
    assert detail_res.status_code == 200
    detail = detail_res.json()
    assert detail["id"] == context["id"]
    assert detail["name"] == "Detail Context"

    missing_res = client.get(f"/api/v1/contexts/{uuid.uuid4()}")
    assert missing_res.status_code == 404
    detail_text = missing_res.json()["detail"]
    assert detail_text
    assert ("not found" in detail_text.lower()) or ("찾을 수 없습니다" in detail_text)


def test_project_detail_and_not_found(client: TestClient):
    """프로젝트 상세 조회와 404 응답을 검증한다."""
    workspace = _create_workspace(client)
    project = _create_project(client, workspace_id=workspace["id"], name="Detail Project")

    detail_res = client.get(f"/api/v1/projects/{project['id']}")
    assert detail_res.status_code == 200
    detail = detail_res.json()
    assert detail["id"] == project["id"]
    assert detail["name"] == "Detail Project"

    missing_res = client.get(f"/api/v1/projects/{uuid.uuid4()}")
    assert missing_res.status_code == 404
    detail_text = missing_res.json()["detail"]
    assert detail_text
    assert ("not found" in detail_text.lower()) or ("찾을 수 없습니다" in detail_text)


def test_workspace_listing_and_stats(client: TestClient):
    """워크스페이스 리스트와 통계 API를 검증한다."""
    workspace = _create_workspace(client, name="Stats Workspace")
    _create_context(client, workspace_id=workspace["id"], name="Stats Context")
    _create_project(client, workspace_id=workspace["id"], name="Stats Project")

    list_res = client.get("/api/v1/workspaces")
    assert list_res.status_code == 200
    listing = list_res.json()
    assert listing["total"] >= 1
    assert any(item["id"] == workspace["id"] for item in listing["workspaces"])

    stats_res = client.get(f"/api/v1/workspaces/{workspace['id']}/stats")
    assert stats_res.status_code == 200
    stats = stats_res.json()
    assert stats["workspace_id"] == workspace["id"]
    assert stats["totals"]["projects"] >= 1
    assert stats["totals"]["contexts"] >= 1


def test_workspace_invalid_uuid_validation(client: TestClient):
    """잘못된 UUID를 전달하면 FastAPI가 422를 반환하는지 확인한다."""
    invalid_id = "not-a-uuid"
    endpoints = [
        f"/api/v1/workspaces/{invalid_id}",
        f"/api/v1/workspaces/{invalid_id}/projects",
        f"/api/v1/workspaces/{invalid_id}/contexts",
    ]

    for endpoint in endpoints:
        response = client.get(endpoint)
        assert response.status_code == 422
