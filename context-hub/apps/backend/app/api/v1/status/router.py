from __future__ import annotations

import time
from datetime import UTC, datetime
from typing import Literal

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.services.document_conversion_service import DocumentConversionService

router = APIRouter()


class ServiceStatus(BaseModel):
    name: str
    status: Literal["up", "down"]
    message: str
    latency_ms: int | None = None
    checked_at: str


class StatusResponse(BaseModel):
    overall: Literal["healthy", "degraded"]
    avg_latency_ms: float | None = None
    services: list[ServiceStatus]


def _utc_now_iso() -> str:
    return datetime.now(UTC).isoformat()


@router.get("", response_model=StatusResponse)
def get_platform_status(db: Session = Depends(get_db)) -> StatusResponse:
    services: list[ServiceStatus] = []

    # API self status (cheap check)
    start = time.perf_counter()
    api_status = ServiceStatus(
        name="API (core)",
        status="up",
        message="Context Hub API is running",
        latency_ms=int((time.perf_counter() - start) * 1000),
        checked_at=_utc_now_iso(),
    )
    services.append(api_status)

    # Document Conversion service
    try:
        start = time.perf_counter()
        conv = DocumentConversionService()
        health = conv.health_check()
        latency_ms = int((time.perf_counter() - start) * 1000)
        services.append(
            ServiceStatus(
                name="Document Conversion (Python)",
                status="up" if health.get("status") in {"ok", "healthy"} else "down",
                message=health.get("message", "Document conversion health"),
                latency_ms=latency_ms,
                checked_at=_utc_now_iso(),
            )
        )
    except Exception as e:
        services.append(
            ServiceStatus(
                name="Document Conversion (Python)",
                status="down",
                message=f"error: {str(e)}",
                latency_ms=None,
                checked_at=_utc_now_iso(),
            )
        )

    # Database quick check (SELECT 1)
    try:
        start = time.perf_counter()
        db.execute(text("SELECT 1"))
        latency_ms = int((time.perf_counter() - start) * 1000)
        services.append(
            ServiceStatus(
                name="Database (Postgres)",
                status="up",
                message="query ok",
                latency_ms=latency_ms,
                checked_at=_utc_now_iso(),
            )
        )
    except Exception as e:
        services.append(
            ServiceStatus(
                name="Database (Postgres)",
                status="down",
                message=f"error: {str(e)}",
                latency_ms=None,
                checked_at=_utc_now_iso(),
            )
        )

    # Overall status & average latency
    up_latencies = [s.latency_ms for s in services if s.latency_ms is not None]
    avg_latency = sum(up_latencies) / len(up_latencies) if up_latencies else None
    overall = "healthy" if all(s.status == "up" for s in services) else "degraded"

    return StatusResponse(
        overall=overall, avg_latency_ms=avg_latency, services=services
    )
