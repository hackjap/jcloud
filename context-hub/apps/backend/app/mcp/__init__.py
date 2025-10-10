"""
MCP (Model Context Protocol) integration module.

This module provides MCP tool registration and handlers for Context Hub backend.
"""

from .tools import (
    handle_search_context_hub,
)

__all__ = ["handle_search_context_hub"]
