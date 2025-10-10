"""
Simple backend-side TemplateRegistry stub to support /apply-template endpoint.

This mirrors the frontend concept but keeps logic minimal to avoid coupling.
"""

from __future__ import annotations

from typing import Any


class TemplateResult:
    def __init__(
        self,
        markdown: str,
        metadata: dict[str, Any] | None = None,
        issues: list[str] | None = None,
    ):
        self.markdown = markdown
        self.metadata = metadata or {}
        self.issues = issues or []


class TemplateRegistry:
    KNOWN_TEMPLATES = {
        "service-description",
        "api-changelog",
        "test-report",
        "transaction-spec",
    }

    @classmethod
    def apply(cls, template_id: str, raw_markdown: str) -> TemplateResult:
        # For now, keep backend logic simple and return pass-through markdown.
        # Frontend performs rich preview/transformations; backend just records metadata.
        metadata: dict[str, Any] = {"templateId": template_id}

        # Optionally, minimal headings normalization for known templates
        if (
            template_id == "service-description"
            and not raw_markdown.lstrip().startswith("#")
        ):
            raw_markdown = f"# Service Description\n\n{raw_markdown.strip()}\n"
        elif template_id == "api-changelog" and not raw_markdown.lstrip().startswith(
            "#"
        ):
            raw_markdown = f"# API ChangeLog\n\n{raw_markdown.strip()}\n"
        elif template_id == "test-report" and not raw_markdown.lstrip().startswith("#"):
            raw_markdown = f"# Test Report\n\n{raw_markdown.strip()}\n"
        elif template_id == "transaction-spec" and not raw_markdown.lstrip().startswith(
            "#"
        ):
            raw_markdown = f"# 거래 문서\n\n{raw_markdown.strip()}\n"

        issues: list[str] = []
        if template_id not in cls.KNOWN_TEMPLATES:
            issues.append("Unknown template (backend)")

        return TemplateResult(markdown=raw_markdown, metadata=metadata, issues=issues)
