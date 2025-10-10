"""
Markdown sanitizer utilities

Removes noisy or unwanted tokens produced during conversion (e.g., NaN, null)
and applies light formatting normalization to keep content clean before
persisting or passing to AI.
"""

from __future__ import annotations

import re

_TOKEN_PATTERNS = [
    re.compile(r"(?i)\bNaN\b"),
    re.compile(r"(?i)\bnull\b"),
    re.compile(r"(?i)\bnone\b"),
    re.compile(r"(?i)\binfinity\b"),
]


def _strip_zero_width_chars(text: str) -> str:
    # Remove zero-width space and similar control chars often leaking from PDFs
    return re.sub(r"[\u200B-\u200D\uFEFF]", "", text)


def sanitize_markdown(markdown: str) -> str:
    """Return a sanitized markdown string.

    Rules:
    - Remove common placeholder tokens: NaN/null/none/infinity (case-insensitive)
    - Collapse 3+ blank lines to at most 2
    - Trim trailing spaces
    - Remove zero-width characters
    - Clean simple table cells like `| NaN |` -> `|  |`
    """
    if not markdown:
        return markdown

    text = _strip_zero_width_chars(markdown)

    # Remove placeholder tokens
    for pat in _TOKEN_PATTERNS:
        text = pat.sub("", text)

    # Clean simple table cells where only spaces remain
    # Convert patterns like `|    |` to `| |` (single space) for readability
    text = re.sub(r"\|\s+\|", "| |", text)

    # Collapse excessive blank lines
    text = re.sub(r"\n{3,}", "\n\n", text)

    # Trim trailing spaces on each line
    text = "\n".join(line.rstrip() for line in text.splitlines())

    return text.strip()
