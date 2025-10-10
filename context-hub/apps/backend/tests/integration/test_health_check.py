"""
Test cases for the main FastAPI application.
"""

from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_health_check():
    """Test the health check endpoint."""
    response = client.get("/health")
    assert response.status_code == 200
    
    data = response.json()
    assert data["status"] == "healthy"
    assert "message" in data
    assert data["message"] == "Context Hub API is running"


def test_root_docs():
    """Test that API documentation is accessible."""
    response = client.get("/docs")
    assert response.status_code == 200 