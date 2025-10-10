"""
File validation utilities
"""

import logging
import os
import tempfile
import uuid
from pathlib import Path

logger = logging.getLogger(__name__)

# Supported file extensions and their MIME types
SUPPORTED_EXTENSIONS = {
    ".pdf": "application/pdf",
    ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ".html": "text/html",
    ".htm": "text/html",
    ".csv": "text/csv",
    ".txt": "text/plain",
    ".md": "text/markdown",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".gif": "image/gif",
    ".bmp": "image/bmp",
    ".tiff": "image/tiff",
    ".tif": "image/tiff",
}


def validate_file_size(file_size: int, max_size: int) -> bool:
    """Validate file size"""
    return file_size <= max_size


def validate_file_type_by_extension(
    filename: str, allowed_extensions: set[str]
) -> bool:
    """
    Validate file type by extension

    Args:
        filename: Original filename
        allowed_extensions: Set of allowed file extensions (e.g., {'.pdf', '.docx'})

    Returns:
        True if file extension is allowed, False otherwise
    """
    file_extension = Path(filename).suffix.lower()
    return file_extension in allowed_extensions


def is_supported_extension(filename: str) -> bool:
    """Check if file extension is supported"""
    file_extension = Path(filename).suffix.lower()
    return file_extension in SUPPORTED_EXTENSIONS


def get_mime_type_by_extension(filename: str) -> str | None:
    """Get MIME type by file extension"""
    file_extension = Path(filename).suffix.lower()
    return SUPPORTED_EXTENSIONS.get(file_extension)


def sanitize_filename(filename: str) -> str:
    """
    Sanitize filename to prevent path traversal attacks

    Args:
        filename: Original filename

    Returns:
        Sanitized filename
    """
    # Remove any path components
    filename = os.path.basename(filename)

    # Replace potentially dangerous characters
    dangerous_chars = ["..", "/", "\\", ":", "*", "?", '"', "<", ">", "|"]
    for char in dangerous_chars:
        filename = filename.replace(char, "_")

    # Ensure filename is not empty
    if not filename or filename.startswith("."):
        timestamp = str(uuid.uuid4())[:8]
        filename = f"uploaded_file_{timestamp}.bin"

    return filename


async def save_uploaded_file(file_content: bytes, filename: str) -> str:
    """
    Save uploaded file to temporary location

    Args:
        file_content: File content as bytes
        filename: Original filename

    Returns:
        Path to saved temporary file
    """
    # Sanitize filename
    safe_filename = sanitize_filename(filename)

    # Create temporary file
    temp_dir = tempfile.gettempdir()
    temp_filename = f"{uuid.uuid4()}_{safe_filename}"
    temp_path = os.path.join(temp_dir, temp_filename)

    try:
        with open(temp_path, "wb") as f:
            f.write(file_content)

        logger.info(f"File saved to temporary location: {temp_path}")
        return temp_path

    except Exception as e:
        logger.error(f"Failed to save file: {str(e)}")
        raise


def cleanup_temp_file(file_path: str) -> None:
    """
    Clean up temporary file

    Args:
        file_path: Path to temporary file
    """
    try:
        if os.path.exists(file_path):
            os.remove(file_path)
            logger.info(f"Cleaned up temporary file: {file_path}")
    except Exception as e:
        logger.warning(f"Failed to cleanup temp file {file_path}: {str(e)}")
