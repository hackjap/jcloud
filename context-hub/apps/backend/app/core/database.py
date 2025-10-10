"""
Database configuration and session management.

Sets up SQLAlchemy database connection and session management for Context Hub.
"""

from collections.abc import Generator

from sqlalchemy import create_engine
from sqlalchemy.orm import Session, declarative_base, sessionmaker

from app.core.config import settings

# Hardcoded pool configuration (aligned with Supabase pool size=30)
# Rationale: Single pod. Keep total app concurrency below DB limit with safety margin.
DB_POOL_SIZE = 14
DB_MAX_OVERFLOW = 8
DB_POOL_TIMEOUT = 12

# Create database engine with optimized settings for Supabase
engine = create_engine(
    settings.DATABASE_URL,
    pool_pre_ping=True,
    pool_recycle=300,
    pool_timeout=DB_POOL_TIMEOUT,
    pool_size=DB_POOL_SIZE,
    max_overflow=DB_MAX_OVERFLOW,
    echo=settings.DEBUG,
    connect_args={"connect_timeout": 10, "application_name": "context_hub_api"},
)

# Create SessionLocal class
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Create Base class for declarative models
Base = declarative_base()


def get_db() -> Generator[Session, None, None]:
    """
    Dependency function to get database session.

    Yields:
        Session: Database session instance
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
