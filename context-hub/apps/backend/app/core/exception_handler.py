"""
Exception handling utilities for secure error responses.

Provides utilities to handle exceptions securely by preventing sensitive
information leakage while maintaining proper logging.
"""

import logging
import os
from typing import Any

from fastapi import HTTPException
from sqlalchemy.exc import SQLAlchemyError

from .exceptions import (
    AlreadyExistsError,
    ContextHubException,
    ContextValidationError,
    DatabaseError,
    MCPProtocolError,
    NotFoundError,
)

logger = logging.getLogger(__name__)


def _get_debug_mode() -> bool:
    """Get debug mode from environment variable."""
    return os.getenv("DEBUG", "false").lower() == "true"


# Safe error messages for production (Korean)
SAFE_ERROR_MESSAGES = {
    "internal_error": "내부 오류가 발생했습니다. 잠시 후 다시 시도해주세요.",
    "not_found": "요청하신 리소스를 찾을 수 없습니다.",
    "already_exists": "해당 리소스가 이미 존재합니다.",
    "validation_error": "입력 데이터가 올바르지 않습니다.",
    "database_error": "데이터베이스 오류가 발생했습니다. 잠시 후 다시 시도해주세요.",
    "mcp_error": "통신 오류가 발생했습니다. 잠시 후 다시 시도해주세요.",
}


def get_safe_error_message(exception: Exception) -> str:
    """
    Get a safe error message for client response.

    Args:
        exception: The exception that occurred

    Returns:
        A safe error message string
    """
    if isinstance(exception, NotFoundError):
        return SAFE_ERROR_MESSAGES["not_found"]
    elif isinstance(exception, AlreadyExistsError):
        return SAFE_ERROR_MESSAGES["already_exists"]
    elif isinstance(exception, (ContextValidationError, ValueError)):
        return SAFE_ERROR_MESSAGES["validation_error"]
    elif isinstance(exception, (DatabaseError, SQLAlchemyError)):
        return SAFE_ERROR_MESSAGES["database_error"]
    elif isinstance(exception, MCPProtocolError):
        return SAFE_ERROR_MESSAGES["mcp_error"]
    else:
        return SAFE_ERROR_MESSAGES["internal_error"]


def log_exception(exception: Exception, context: dict[str, Any] = None) -> None:
    """
    Log exception details for debugging purposes.

    Args:
        exception: The exception to log
        context: Additional context information
    """
    context = context or {}
    logger.error(
        "Exception occurred: %s",
        str(exception),
        exc_info=True,
        extra={"context": context},
    )


def handle_exception(
    exception: Exception, default_status_code: int = 500, context: dict[str, Any] = None
) -> HTTPException:
    """
    Handle exceptions securely by logging details and returning safe messages.

    Args:
        exception: The exception to handle
        default_status_code: Default HTTP status code if not determined from exception
        context: Additional context for logging

    Returns:
        HTTPException with safe error message
    """
    # Log the actual exception for debugging
    log_exception(exception, context)

    # Determine status code
    status_code = default_status_code
    if isinstance(exception, ContextHubException):
        status_code = exception.status_code
    elif isinstance(exception, ValueError):
        status_code = 400

    # Get safe error message
    if _get_debug_mode() and isinstance(exception, (NotFoundError, AlreadyExistsError)):
        # In debug mode, allow some custom exception messages
        detail = exception.message if hasattr(exception, "message") else str(exception)
    else:
        # In production, use safe messages
        detail = get_safe_error_message(exception)

    return HTTPException(status_code=status_code, detail=detail)


def handle_database_exception(exception: Exception) -> HTTPException:
    """
    Handle database-specific exceptions with extra security considerations.

    Args:
        exception: The database exception

    Returns:
        HTTPException with safe error message
    """
    # Always log database exceptions
    log_exception(exception, {"type": "database"})

    # Never expose database details in production
    if _get_debug_mode() and isinstance(exception, ContextHubException):
        detail = str(exception)
    else:
        detail = SAFE_ERROR_MESSAGES["database_error"]

    status_code = 500
    if isinstance(exception, ContextHubException):
        status_code = exception.status_code

    return HTTPException(status_code=status_code, detail=detail)


def handle_validation_exception(exception: Exception) -> HTTPException:
    """
    Handle validation exceptions with appropriate error messages.

    Args:
        exception: The validation exception

    Returns:
        HTTPException with safe error message
    """
    log_exception(exception, {"type": "validation"})

    # Validation errors can be more descriptive as they don't typically
    # contain sensitive system information
    if isinstance(exception, ContextValidationError):
        detail = (
            str(exception)
            if _get_debug_mode()
            else SAFE_ERROR_MESSAGES["validation_error"]
        )
    else:
        detail = SAFE_ERROR_MESSAGES["validation_error"]

    return HTTPException(status_code=400, detail=detail)
