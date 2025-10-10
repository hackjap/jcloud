"""
Tests for exception handler utilities.
"""

import os
from unittest.mock import patch
from sqlalchemy.exc import SQLAlchemyError
from fastapi import HTTPException

from app.core.exception_handler import (
    get_safe_error_message,
    handle_exception,
    handle_database_exception,
    handle_validation_exception,
    SAFE_ERROR_MESSAGES,
)
from app.core.exceptions import (
    NotFoundError,
    AlreadyExistsError,
    ContextValidationError,
    DatabaseError,
    MCPProtocolError,
)


class TestGetSafeErrorMessage:
    """Test safe error message generation."""
    
    def test_not_found_error(self):
        """Should return safe not found message."""
        error = NotFoundError("Project with ID 123 not found")
        result = get_safe_error_message(error)
        assert result == SAFE_ERROR_MESSAGES["not_found"]
    
    def test_already_exists_error(self):
        """Should return safe already exists message."""
        error = AlreadyExistsError("Project already exists")
        result = get_safe_error_message(error)
        assert result == SAFE_ERROR_MESSAGES["already_exists"]
    
    def test_validation_error(self):
        """Should return safe validation error message."""
        error = ContextValidationError("Invalid data")
        result = get_safe_error_message(error)
        assert result == SAFE_ERROR_MESSAGES["validation_error"]
    
    def test_database_error(self):
        """Should return safe database error message."""
        error = DatabaseError("Connection failed")
        result = get_safe_error_message(error)
        assert result == SAFE_ERROR_MESSAGES["database_error"]
    
    def test_sqlalchemy_error(self):
        """Should return safe database error message for SQLAlchemy errors."""
        error = SQLAlchemyError("Database connection lost")
        result = get_safe_error_message(error)
        assert result == SAFE_ERROR_MESSAGES["database_error"]
    
    def test_mcp_protocol_error(self):
        """Should return safe MCP error message."""
        error = MCPProtocolError("Protocol error")
        result = get_safe_error_message(error)
        assert result == SAFE_ERROR_MESSAGES["mcp_error"]
    
    def test_generic_exception(self):
        """Should return safe internal error message for generic exceptions."""
        error = Exception("Some internal error with sensitive info")
        result = get_safe_error_message(error)
        assert result == SAFE_ERROR_MESSAGES["internal_error"]


class TestHandleException:
    """Test exception handling."""
    
    @patch('app.core.exception_handler.logger')
    def test_handle_not_found_error_production(self, mock_logger):
        """Should handle NotFoundError safely in production mode."""
        with patch.dict(os.environ, {"DEBUG": "false"}):
            error = NotFoundError("Project with ID 123 not found")
            result = handle_exception(error)
            
            assert isinstance(result, HTTPException)
            assert result.status_code == 404
            assert result.detail == SAFE_ERROR_MESSAGES["not_found"]
            mock_logger.error.assert_called_once()
    
    @patch('app.core.exception_handler.logger')
    def test_handle_not_found_error_debug(self, mock_logger):
        """Should handle NotFoundError with original message in debug mode."""
        with patch.dict(os.environ, {"DEBUG": "true"}):
            error = NotFoundError("Project with ID 123 not found")
            result = handle_exception(error)
            
            assert isinstance(result, HTTPException)
            assert result.status_code == 404
            assert "Project with ID 123 not found" in result.detail
            mock_logger.error.assert_called_once()
    
    @patch('app.core.exception_handler.logger')
    def test_handle_generic_exception(self, mock_logger):
        """Should handle generic exceptions safely."""
        error = Exception("Database connection string: user:pass@host:5432/db")
        result = handle_exception(error, default_status_code=500)
        
        assert isinstance(result, HTTPException)
        assert result.status_code == 500
        assert result.detail == SAFE_ERROR_MESSAGES["internal_error"]
        assert "user:pass@host" not in result.detail
        mock_logger.error.assert_called_once()
    
    @patch('app.core.exception_handler.logger')
    def test_handle_exception_with_context(self, mock_logger):
        """Should log context information."""
        error = Exception("Some error")
        context = {"operation": "test_operation", "user_id": "123"}
        
        handle_exception(error, context=context)
        
        mock_logger.error.assert_called_once()
        call_args = mock_logger.error.call_args
        assert call_args[1]["extra"]["context"] == context


class TestHandleDatabaseException:
    """Test database exception handling."""
    
    @patch('app.core.exception_handler.logger')
    def test_handle_sqlalchemy_error(self, mock_logger):
        """Should handle SQLAlchemy errors safely."""
        error = SQLAlchemyError("connection to server at localhost failed")
        result = handle_database_exception(error)
        
        assert isinstance(result, HTTPException)
        assert result.status_code == 500
        assert result.detail == SAFE_ERROR_MESSAGES["database_error"]
        assert "localhost" not in result.detail
        mock_logger.error.assert_called_once()
    
    @patch('app.core.exception_handler.logger')
    def test_handle_database_error_debug_mode(self, mock_logger):
        """Should handle database errors in debug mode."""
        with patch.dict(os.environ, {"DEBUG": "true"}):
            error = DatabaseError("Query failed on table users")
            result = handle_database_exception(error)
            
            assert isinstance(result, HTTPException)
            assert result.status_code == 500
            # In debug mode, custom database errors show more detail
            assert "Query failed on table users" in result.detail


class TestHandleValidationException:
    """Test validation exception handling."""
    
    @patch('app.core.exception_handler.logger')
    def test_handle_context_validation_error(self, mock_logger):
        """Should handle context validation errors."""
        error = ContextValidationError("Invalid JSON format")
        result = handle_validation_exception(error)
        
        assert isinstance(result, HTTPException)
        assert result.status_code == 400
        mock_logger.error.assert_called_once()
    
    @patch('app.core.exception_handler.logger')
    def test_handle_value_error(self, mock_logger):
        """Should handle ValueError as validation error."""
        error = ValueError("Invalid input value")
        result = handle_validation_exception(error)
        
        assert isinstance(result, HTTPException)
        assert result.status_code == 400
        assert result.detail == SAFE_ERROR_MESSAGES["validation_error"]