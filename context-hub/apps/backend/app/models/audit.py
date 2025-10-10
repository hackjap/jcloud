"""
Audit log model for Context Hub.

Defines the Pydantic models for audit logging data structures.
"""

from datetime import datetime
from typing import Any
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class AuditLogBase(BaseModel):
    """Base audit log model with common fields."""

    action: str = Field(
        ...,
        max_length=100,
        description="Action performed (create, update, delete, read)",
    )
    table_name: str = Field(
        ..., max_length=100, description="Table name where action was performed"
    )
    record_id: UUID | None = Field(None, description="ID of the affected record")
    old_values: dict[str, Any] | None = Field(
        None, description="Previous values before change"
    )
    new_values: dict[str, Any] | None = Field(
        None, description="New values after change"
    )
    user_id: UUID | None = Field(None, description="User ID who performed the action")
    ip_address: str | None = Field(None, description="IP address of the user")
    user_agent: str | None = Field(None, description="User agent string")


class AuditLogCreate(AuditLogBase):
    """Model for creating a new audit log entry."""

    pass


class AuditLog(AuditLogBase):
    """Complete audit log model with all fields."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID = Field(..., description="Audit log ID")
    created_at: datetime = Field(..., description="Creation timestamp")


class AuditLogList(BaseModel):
    """Model for audit log list response."""

    audit_logs: list[AuditLog] = Field(..., description="List of audit logs")
    total: int = Field(..., description="Total number of audit logs")
    page: int = Field(..., description="Current page number")
    size: int = Field(..., description="Page size")
    has_next: bool = Field(..., description="Whether there are more pages")


class AuditLogSearch(BaseModel):
    """Model for audit log search parameters."""

    action: str | None = Field(None, description="Filter by action")
    table_name: str | None = Field(None, description="Filter by table name")
    record_id: UUID | None = Field(None, description="Filter by record ID")
    user_id: UUID | None = Field(None, description="Filter by user ID")
    start_date: datetime | None = Field(None, description="Start date for filtering")
    end_date: datetime | None = Field(None, description="End date for filtering")
    page: int = Field(default=1, ge=1, description="Page number")
    size: int = Field(default=20, ge=1, le=100, description="Page size")


class AuditLogSummary(BaseModel):
    """Model for audit log summary statistics."""

    total_actions: int = Field(..., description="Total number of actions")
    actions_by_type: dict[str, int] = Field(..., description="Actions grouped by type")
    actions_by_table: dict[str, int] = Field(
        ..., description="Actions grouped by table"
    )
    recent_activity: list[AuditLog] = Field(..., description="Recent audit log entries")
