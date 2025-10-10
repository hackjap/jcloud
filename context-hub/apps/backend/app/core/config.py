"""
Application configuration module.

Defines settings and configuration for the Context Hub backend application.
Uses pydantic-settings for environment variable management.
"""

import os

from pydantic import ConfigDict, Field, field_validator
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """Application settings with environment variable support."""

    # Load environment-specific .env file
    APP_ENV: str = os.getenv("APP_ENV", "development")

    model_config = ConfigDict(
        env_file=".env",  # Always use .env file in the current directory
        case_sensitive=True,
        extra="ignore",  # Ignore extra fields like PERPLEXITY_API_KEY
    )

    # Application settings
    APP_NAME: str = "Context Hub API"
    DEBUG: bool = Field(default=False, description="Enable debug mode")
    WEB_DOMAIN: str = Field(
        default="http://localhost:3000", description="Web domain for frontend links"
    )

    # API settings
    API_VERSION: str = "v1"
    SERVER_PORT: int = Field(default=8000, description="Server port")

    # CORS settings
    ALLOWED_ORIGINS: list[str] = Field(
        default=[
            # Development origins
            "http://localhost:3000",
            "http://127.0.0.1:3000",
            "http://localhost:3001",
            "http://127.0.0.1:3001",
            "http://localhost:5173",  # Vite default dev server
            "http://127.0.0.1:5173",
            # Production origins
            "https://context-hub.dev.trb.com",
            "https://context-api.dev.trb.com",
        ],
        description="List of allowed CORS origins",
    )

    # Supabase settings
    SUPABASE_URL: str = Field(description="Supabase project URL")
    SUPABASE_KEY: str = Field(description="Supabase anon key")
    SUPABASE_SERVICE_ROLE_KEY: str = Field(description="Supabase service role key")

    # Database settings
    DATABASE_URL: str = Field(description="PostgreSQL database URL")

    # Storage settings
    STORAGE_BUCKET: str = Field(
        default="documents", description="Supabase storage bucket name"
    )

    # Security settings
    SECRET_KEY: str = Field(description="Secret key for JWT tokens")
    ALGORITHM: str = Field(default="HS256", description="JWT algorithm")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = Field(
        default=30, description="Token expiration time"
    )

    # MCP settings
    FASTAPI_BASE_URL: str = Field(
        default="http://localhost:8000",
        description="FastAPI base URL for MCP server integration",
    )

    # AI Configuration
    # OpenAI settings
    OPENAI_API_KEY: str = Field(default="", description="OpenAI API key")
    OPENAI_MODEL: str = Field(default="gpt-4", description="OpenAI model to use")
    OPENAI_MAX_TOKENS: int = Field(
        default=2000, description="Maximum tokens for OpenAI requests"
    )
    OPENAI_TEMPERATURE: float = Field(
        default=0.3, description="OpenAI temperature setting"
    )

    # Anthropic settings
    ANTHROPIC_API_KEY: str = Field(default="", description="Anthropic API key")
    ANTHROPIC_MODEL: str = Field(
        default="claude-3-sonnet-20240229", description="Anthropic model to use"
    )
    ANTHROPIC_MAX_TOKENS: int = Field(
        default=2000, description="Maximum tokens for Anthropic requests"
    )
    ANTHROPIC_TEMPERATURE: float = Field(
        default=0.3, description="Anthropic temperature setting"
    )

    # AI feature settings
    AI_PROVIDER: str = Field(
        default="openai", description="Default AI provider (openai or anthropic)"
    )
    AI_FEATURES_ENABLED: bool = Field(
        default=False, description="Enable AI features (requires valid API keys)"
    )
    AI_PROCESSING_TIMEOUT: int = Field(
        default=60, description="Maximum time (seconds) for AI processing requests"
    )
    AI_CACHE_ENABLED: bool = Field(
        default=True, description="Enable caching for AI responses"
    )
    AI_RATE_LIMIT_PER_MINUTE: int = Field(
        default=20, description="Maximum AI API calls per minute per user"
    )

    # n8n 웹훅 설정
    N8N_WEBHOOK_URL: str = Field(
        default="", description="n8n webhook URL for automation workflows"
    )

    # Normalize boolean-like env inputs (e.g., "false ", "ON", "0")
    @field_validator("DEBUG", mode="before")
    @classmethod
    def normalize_debug(cls, value):
        if isinstance(value, str):
            lowered = value.strip().lower()
            if lowered in {"1", "true", "yes", "on"}:
                return True
            if lowered in {"0", "false", "no", "off", ""}:
                return False
        return value

    @field_validator("AI_FEATURES_ENABLED", "AI_CACHE_ENABLED", mode="before")
    @classmethod
    def normalize_ai_booleans(cls, value):
        if isinstance(value, str):
            lowered = value.strip().lower()
            if lowered in {"1", "true", "yes", "on"}:
                return True
            if lowered in {"0", "false", "no", "off", ""}:
                return False
        return value

    @field_validator("AI_PROVIDER", mode="before")
    @classmethod
    def validate_ai_provider(cls, value):
        if isinstance(value, str):
            value = value.strip().lower()
            if value not in {"openai", "anthropic"}:
                return "openai"  # Default fallback
        return value

    # Enforce BACKEND_PORT as the only accepted env for dev; ignore SERVER_PORT env
    @field_validator("SERVER_PORT", mode="before")
    @classmethod
    def derive_server_port(cls, _value):
        env_backend_port = os.getenv("BACKEND_PORT")
        if env_backend_port:
            try:
                return int(env_backend_port)
            except Exception:
                return 8000
        return 8000


# Global settings instance
settings = Settings()
