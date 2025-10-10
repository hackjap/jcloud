"""
Custom exceptions for Context Hub application.

Defines application-specific exceptions for better error handling.
"""

from typing import Any


class ContextHubException(Exception):
    """Base exception for Context Hub application."""

    def __init__(
        self,
        message: str,
        status_code: int = 500,
        details: dict[str, Any] | None = None,
    ):
        self.message = message
        self.status_code = status_code
        self.details = details or {}
        super().__init__(self.message)


class ContextNotFoundError(ContextHubException):
    """Raised when a context is not found."""

    def __init__(self, context_id: str, details: dict[str, Any] | None = None):
        message = f"Context with ID {context_id} not found"
        super().__init__(message, status_code=404, details=details)


class ContextValidationError(ContextHubException):
    """Raised when context validation fails."""

    def __init__(self, message: str, details: dict[str, Any] | None = None):
        super().__init__(
            f"Context validation error: {message}", status_code=400, details=details
        )


class DatabaseError(ContextHubException):
    """Raised when database operations fail."""

    def __init__(self, message: str, details: dict[str, Any] | None = None):
        super().__init__(f"Database error: {message}", status_code=500, details=details)


class NotFoundError(ContextHubException):
    """Raised when a resource is not found."""

    def __init__(self, message: str, details: dict[str, Any] | None = None):
        super().__init__(message, status_code=404, details=details)


class AlreadyExistsError(ContextHubException):
    """Raised when a resource already exists."""

    def __init__(self, message: str, details: dict[str, Any] | None = None):
        super().__init__(message, status_code=409, details=details)


class ValidationError(ContextHubException):
    """Raised when data validation fails."""

    def __init__(self, message: str, details: dict[str, Any] | None = None):
        super().__init__(
            f"Validation error: {message}", status_code=400, details=details
        )


class MCPProtocolError(ContextHubException):
    """Raised when MCP protocol operations fail."""

    def __init__(self, message: str, details: dict[str, Any] | None = None):
        super().__init__(
            f"MCP protocol error: {message}", status_code=400, details=details
        )
