"""
Tests for MCP (Model Context Protocol) tools.

Tests the MCP tool registration, handler functions, and endpoint integration.
"""

import pytest
from unittest.mock import Mock, patch, AsyncMock
from uuid import uuid4

from fastapi.testclient import TestClient

from app.main import app
from app.mcp.tools import handle_search_context_hub


class TestMCPTools:
    """Test cases for MCP tools registration and handlers."""

    @pytest.fixture
    def client(self):
        """Create test client."""
        return TestClient(app)

    @pytest.fixture
    def mock_context(self):
        """Create mock context for testing."""
        context_id = uuid4()
        mock_context = Mock()
        mock_context.id = context_id
        mock_context.name = "Test MCP Context"
        mock_context.description = "Test context for MCP tool"
        mock_context.context_type = "session"
        mock_context.content = {"test": "data"}
        mock_context.document_ids = []
        mock_context.session_id = "test_session"
        mock_context.user_id = None
        mock_context.version = "1.0.0"
        mock_context.is_active = True
        mock_context.metadata = {}
        mock_context.created_at = "2024-01-01T00:00:00Z"
        mock_context.updated_at = "2024-01-01T00:00:00Z"
        mock_context.created_by = None
        mock_context.updated_by = None
        
        # Add model_dump method for Pydantic compatibility
        def mock_model_dump():
            return {
                "id": str(mock_context.id),
                "name": mock_context.name,
                "description": mock_context.description,
                "context_type": mock_context.context_type,
                "content": mock_context.content,
                "document_ids": mock_context.document_ids,
                "session_id": mock_context.session_id,
                "user_id": mock_context.user_id,
                "version": mock_context.version,
                "is_active": mock_context.is_active,
                "metadata": mock_context.metadata,
                "created_at": mock_context.created_at,
                "updated_at": mock_context.updated_at,
                "created_by": mock_context.created_by,
                "updated_by": mock_context.updated_by
            }
        mock_context.model_dump = mock_model_dump
        
        return mock_context

    def test_mcp_tools_module_import(self):
        """Test that MCP tools module can be imported successfully."""
        from app.mcp import tools
        assert hasattr(tools, 'handle_search_context_hub')
        # If no exception is raised, import is successful

    @patch('app.mcp.tools.httpx.AsyncClient')
    async def test_handle_search_context_hub_by_id(self, mock_client, mock_context):
        """Test MCP handler with specific context ID."""
        # Setup HTTP client mock
        mock_response = Mock()
        mock_response.status_code = 200
        mock_response.json.return_value = mock_context.model_dump()
        
        mock_client_instance = AsyncMock()
        mock_client_instance.get.return_value = mock_response
        mock_client.return_value.__aenter__.return_value = mock_client_instance
        
        # Test handler
        result = await handle_search_context_hub(
            context_id=str(mock_context.id)
        )
        
        # Assertions
        assert result['success'] is True
        assert result['total_count'] == 1
        assert len(result['contexts']) == 1
        assert 'response_time_ms' in result

    @patch('app.mcp.tools.httpx.AsyncClient')
    async def test_handle_search_context_hub_error(self, mock_client):
        """Test MCP handler with connection error."""
        # Setup HTTP client mock to raise connection error
        mock_client.side_effect = Exception("Connection failed")
        
        # Test handler
        result = await handle_search_context_hub(
            context_id=str(uuid4())
        )
        
        # Assertions
        assert result['success'] is False
        assert result['total_count'] == 0
        assert len(result['contexts']) == 0
        assert 'error' in result
        assert 'response_time_ms' in result


class TestMCPServer:
    """Test cases for standalone MCP server."""

    def test_mcp_server_import(self):
        """Test that MCP server module can be imported."""
        import sys
        import os
        
        # Add backend directory to path for import
        backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
        sys.path.insert(0, backend_dir)
        
        try:
            import mcp_server
            # function is now get_context with tool name 'get-context'
            assert hasattr(mcp_server, 'get_context')
        except ImportError:
            pytest.skip("MCP server requires fastmcp dependency")
        finally:
            if backend_dir in sys.path:
                sys.path.remove(backend_dir)