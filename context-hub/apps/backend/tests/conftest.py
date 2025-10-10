"""
Configuration for pytest.

Defines fixtures and hooks for the test suite.
"""

import pytest


@pytest.fixture(scope="session", autouse=True)
def override_settings():
    """Override application settings for the test environment."""
    import os

    os.environ["SUPABASE_URL"] = "http://localhost:54321"
    os.environ["SUPABASE_KEY"] = "test_key"
    os.environ["SUPABASE_SERVICE_ROLE_KEY"] = "test_service_role_key"
    os.environ["DATABASE_URL"] = "postgresql://user:password@localhost:5432/test_db"
    os.environ["SECRET_KEY"] = "test_secret_key"

    # The settings object is lazily loaded, so this override will be effective
    # when it's imported by the test modules.
