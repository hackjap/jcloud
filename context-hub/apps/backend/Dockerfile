##########
# Builder #
##########
FROM python:3.11-slim AS builder

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

# Install uv
COPY --from=ghcr.io/astral-sh/uv:latest /uv /uvx /usr/local/bin/

# Copy only files needed to build the dependencies
COPY apps/backend/pyproject.toml apps/backend/uv.lock apps/backend/README.md ./
COPY apps/backend/app ./app

# Create virtual environment and install dependencies
RUN uv venv /opt/venv

# Enable venv and install dependencies (cache will be used if available)
ENV VIRTUAL_ENV=/opt/venv
ENV PATH="/opt/venv/bin:$PATH"

# Install dependencies into virtual environment
RUN uv sync --frozen --no-dev --no-install-project

# Install the project itself
RUN uv pip install .

############
# Runtime   #
############
FROM python:3.11-slim AS runtime

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    CHANGELOG_PATH=/app/data/CHANGELOG.md

WORKDIR /app

# Create non-root user for security and a writable data directory for changelog
RUN groupadd -r appuser && useradd -r -g appuser -m appuser \
    && mkdir -p /app/data \
    && chown -R appuser:appuser /app/data

# Install system dependencies (OCR + cleanup in single layer)
RUN apt-get update \
    && apt-get install -y --no-install-recommends \
       tesseract-ocr \
       tesseract-ocr-kor \
       tesseract-ocr-eng \
    && rm -rf /var/lib/apt/lists/* \
    && apt-get autoremove -y \
    && apt-get autoclean

# Ensure tesseract can find tessdata (Debian 13/trixie uses v5)
ENV TESSDATA_PREFIX=/usr/share/tesseract-ocr/5/tessdata

# Copy backend changelog into image for dev runtime
COPY CHANGELOG.md /app/data/CHANGELOG.md

# Copy virtual environment from builder
COPY --from=builder /opt/venv /opt/venv

# Enable venv
ENV VIRTUAL_ENV=/opt/venv
ENV PATH="/opt/venv/bin:$PATH"

# Clean up Python bytecode and test files for smaller image
RUN find /opt/venv -name '__pycache__' -type d -prune -exec rm -rf {} + \
    && find /opt/venv -name '*.pyc' -delete \
    && find /opt/venv -type d -name tests -prune -exec rm -rf {} + \
    && find /opt/venv -name '*.so' -exec sh -c 'strip --strip-unneeded "$0" 2>/dev/null || true' {} \;

# Optionally provide default .env for local/dev containers only (no secrets)
COPY apps/backend/.env.dev .env

# Expose port
EXPOSE 8000

# Dev: run as root for permissive file permissions
USER root

# Health check
HEALTHCHECK --interval=30s --timeout=30s --start-period=5s --retries=3 \
    CMD ["python", "-c", "import httpx; httpx.get('http://localhost:8000/health', timeout=5).raise_for_status()"]

# Entrypoint
CMD ["python", "-m", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--proxy-headers", "--forwarded-allow-ips", "*"]
