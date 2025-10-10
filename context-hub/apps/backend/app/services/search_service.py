"""
Search service for fuzzy search functionality.

Provides fuzzy search capabilities with highlighting and relevance scoring.
"""

import logging
import re
import time

from sqlalchemy import String, and_, cast, func, or_
from sqlalchemy.orm import Session

from app.models.context_db import ContextDB
from app.models.search import SearchHighlight, SearchResponse, SearchResult
from app.models.workspace_context_db import WorkspaceContextDB

logger = logging.getLogger(__name__)


class SearchService:
    """Service for fuzzy search operations."""

    def __init__(self):
        self.highlight_pattern = re.compile(r"<mark>(.*?)</mark>", re.IGNORECASE)
        # Security and performance limits
        self.max_keywords = 10  # Prevent excessive OR conditions
        self.min_keyword_length = 2  # Filter out too short keywords

    def _normalize_embedding_status(self, value: str | None) -> str:
        if not value:
            return "processing"
        v = str(value).lower()
        if v == "pending":
            return "processing"
        if v == "completed":
            return "success"
        return v if v in {"processing", "success", "failed"} else "processing"

    def _extract_keywords(self, query: str) -> list[str]:
        """
        Extract and sanitize keywords from search query with synonym expansion.

        Args:
            query: Raw search query string

        Returns:
            List of sanitized keywords with synonyms, limited for performance and security
        """
        if not query or not query.strip():
            return []

        # Step 1: Split by whitespace to get initial words
        raw_keywords = query.strip().split()
        keywords = []

        for keyword in raw_keywords:
            # Step 2: Split each word by language boundaries for mixed-language keywords
            sub_keywords = self._split_by_language_boundary(keyword)

            for sub_keyword in sub_keywords:
                # Step 3: Remove special characters for security
                sanitized = re.sub(
                    r"[^\w\u4e00-\u9fff\u3040-\u309f\u30a0-\u30ff-]", "", sub_keyword
                )

                # Step 4: Filter by length and uniqueness
                if len(
                    sanitized
                ) >= self.min_keyword_length and sanitized.lower() not in [
                    k.lower() for k in keywords
                ]:
                    # Store keywords in lowercase for consistent matching
                    keywords.append(sanitized.lower())

                    # Step 4.5: Add synonyms for better matching
                    synonyms = self._get_synonyms(sanitized.lower())
                    for synonym in synonyms:
                        if (
                            synonym not in [k.lower() for k in keywords]
                            and len(keywords) < self.max_keywords
                        ):
                            keywords.append(synonym)

                # Step 5: Enforce maximum keywords limit for performance
                if len(keywords) >= self.max_keywords:
                    break

            # Early break if max keywords reached
            if len(keywords) >= self.max_keywords:
                break

        return keywords

    def _get_synonyms(self, keyword: str) -> list[str]:
        """
        Get synonyms for common technical terms.

        Args:
            keyword: Keyword to find synonyms for

        Returns:
            List of synonyms
        """
        # Frontend/Backend synonyms
        synonym_map = {
            "frontend": ["프론트엔드", "front-end", "client-side"],
            "프론트엔드": ["frontend", "front-end", "client-side"],
            "backend": ["백엔드", "back-end", "server-side"],
            "백엔드": ["backend", "back-end", "server-side"],
            "api": ["API", "api"],
            "database": ["데이터베이스", "db", "DB"],
            "데이터베이스": ["database", "db", "DB"],
            "guide": ["가이드", "manual", "매뉴얼"],
            "가이드": ["guide", "manual", "매뉴얼"],
            "documentation": ["문서", "문서화", "docs"],
            "문서": ["documentation", "docs", "document"],
        }

        return synonym_map.get(keyword, [])

    def _split_by_language_boundary(self, word: str) -> list[str]:
        """
        Split word by language boundaries (Korean-English, English-Number, etc.).

        Args:
            word: Single word that may contain multiple languages

        Returns:
            List of words split by language boundaries
        """
        if not word or len(word) < 2:
            return [word] if word else []

        # Step 1: Insert spaces between Korean (Hangul) and Latin characters
        # Korean followed by Latin: 트럼본trombone -> 트럼본 trombone
        spaced = re.sub(r"([\uac00-\ud7af]+)([a-zA-Z])", r"\1 \2", word)
        # Latin followed by Korean: trombone트럼본 -> trombone 트럼본
        spaced = re.sub(r"([a-zA-Z])([\uac00-\ud7af]+)", r"\1 \2", spaced)

        # Step 2: Insert spaces between letters and numbers
        # Letter followed by number: music123 -> music 123
        spaced = re.sub(r"([a-zA-Z])(\d)", r"\1 \2", spaced)
        # Number followed by letter: 123music -> 123 music
        spaced = re.sub(r"(\d)([a-zA-Z])", r"\1 \2", spaced)

        # Step 3: Insert spaces between Korean and numbers
        # Korean followed by number: 트럼본123 -> 트럼본 123
        spaced = re.sub(r"([\uac00-\ud7af]+)(\d)", r"\1 \2", spaced)
        # Number followed by Korean: 123트럼본 -> 123 트럼본
        spaced = re.sub(r"(\d)([\uac00-\ud7af]+)", r"\1 \2", spaced)

        # Step 4: Handle additional CJK characters (Chinese, Japanese) if needed
        # CJK followed by Latin: 文档trombone -> 文档 trombone
        spaced = re.sub(
            r"([\u4e00-\u9fff\u3040-\u309f\u30a0-\u30ff]+)([a-zA-Z])", r"\1 \2", spaced
        )
        # Latin followed by CJK: trombone文档 -> trombone 文档
        spaced = re.sub(
            r"([a-zA-Z])([\u4e00-\u9fff\u3040-\u309f\u30a0-\u30ff]+)", r"\1 \2", spaced
        )

        # Step 5: CJK and numbers
        spaced = re.sub(
            r"([\u4e00-\u9fff\u3040-\u309f\u30a0-\u30ff]+)(\d)", r"\1 \2", spaced
        )
        spaced = re.sub(
            r"(\d)([\u4e00-\u9fff\u3040-\u309f\u30a0-\u30ff]+)", r"\1 \2", spaced
        )

        # Step 6: Split by spaces and filter empty strings
        parts = [part.strip() for part in spaced.split() if part.strip()]

        return parts if parts else [word]

    def _build_search_conditions(self, keywords: list[str]):
        """
        Build database search conditions from keywords.

        Args:
            keywords: List of sanitized keywords

        Returns:
            SQLAlchemy OR condition for database query
        """
        if not keywords:
            return None

        conditions = []

        # Keyword-based search conditions
        for keyword in keywords:
            keyword_lower = keyword.lower()
            # Add conditions for each field, each keyword
            conditions.extend(
                [
                    func.lower(ContextDB.name).contains(keyword_lower),
                    func.lower(ContextDB.description).contains(keyword_lower),
                    func.lower(cast(ContextDB.content, String)).contains(keyword_lower),
                    # Search in metadata.tags array
                    func.lower(
                        cast(ContextDB.context_metadata["tags"], String)
                    ).contains(keyword_lower),
                ]
            )

        return or_(*conditions) if conditions else None

    def _calculate_relevance_score(
        self, query: str, text: str, match_count: int
    ) -> float:
        """
        Calculate relevance score based on query match with enhanced core keyword matching and synonym awareness.

        Args:
            query: Search query
            text: Text content to score
            match_count: Number of matches found

        Returns:
            float: Relevance score between 0.0 and 1.0
        """
        if not text or not query:
            return 0.0

        # Convert to lowercase for comparison
        query_lower = query.lower()
        text_lower = text.lower()

        # Extract keywords from query for enhanced matching
        query_keywords = self._extract_keywords(query)
        if not query_keywords:
            query_keywords = query_lower.split()

        # Calculate core keyword match ratio
        core_keyword_matches = sum(
            1 for keyword in query_keywords if keyword.lower() in text_lower
        )
        core_match_ratio = (
            core_keyword_matches / len(query_keywords) if query_keywords else 0.0
        )

        # Calculate synonym matches for cross-language scoring
        original_words = [
            sub_word
            for word in query.strip().split()
            for sub_word in self._split_by_language_boundary(word)
        ]
        synonym_matches_found = set()

        for orig_word in original_words:
            # Check if original word matches
            if orig_word.lower() in text_lower:
                synonym_matches_found.add(orig_word.lower())

            # Check synonym matches
            synonyms = self._get_synonyms(orig_word.lower())
            for synonym in synonyms:
                if synonym.lower() in text_lower:
                    synonym_matches_found.add(synonym.lower())

        # Enhanced synonym match ratio
        synonym_coverage = (
            len(synonym_matches_found) / len(original_words) if original_words else 0.0
        )

        # Enhanced scoring with core keyword emphasis and synonym awareness
        score = 0.0

        # 1. Exact phrase match (highest priority)
        if query_lower in text_lower:
            score = 0.9  # Set base score for exact phrase match
        else:
            # 2. Synonym coverage scoring (major factor for cross-language matching)
            synonym_score = 0.0
            if synonym_coverage >= 0.8:  # 80%+ synonym coverage
                synonym_score = 0.8
            elif synonym_coverage >= 0.5:  # 50%+ synonym coverage
                synonym_score = 0.6
            elif synonym_coverage >= 0.3:  # 30%+ synonym coverage
                synonym_score = 0.4
            elif synonym_coverage > 0:  # Some synonym matches
                synonym_score = 0.2

            # 3. Core keyword coverage scoring
            keyword_score = 0.0
            if core_match_ratio >= 0.8:  # 80%+ keywords match
                keyword_score = 0.7
            elif core_match_ratio >= 0.5:  # 50%+ keywords match
                keyword_score = 0.5
            elif core_match_ratio >= 0.3:  # 30%+ keywords match
                keyword_score = 0.3
            elif core_match_ratio > 0:  # Some keywords match
                keyword_score = 0.1

            # Combine synonym and keyword scores
            # Use max with a small bonus for having both types of matches
            score = max(synonym_score, keyword_score)

            # Add bonus if both synonym and keyword matches exist
            if synonym_score > 0 and keyword_score > 0:
                # Small bonus for having both types of matches (up to 0.1)
                bonus = min(0.1, (synonym_score + keyword_score) * 0.1)
                score = score + bonus

        # 4. Individual word match bonus (always apply if there are word matches)
        query_split_words = [
            sub_word.lower()
            for word in query.strip().split()
            for sub_word in self._split_by_language_boundary(word)
        ]
        word_matches = sum(1 for word in query_split_words if word in text_lower)
        query_words = len(query_split_words)
        if word_matches > 0 and score < 0.9:  # Don't add if exact phrase match
            word_score = (
                word_matches / query_words
            ) * 0.2  # Reduced since synonym coverage is primary
            score += word_score

        # 5. Match frequency bonus (minimal impact)
        frequency_score = min(match_count / 20.0, 0.05)  # Minimal bonus
        score += frequency_score

        # Cap non-exact matches below 0.85 to ensure exact matches always score higher
        if query_lower not in text_lower:
            score = min(score, 0.85)

        # 6. Penalize single low-value keyword matches (but not synonym matches)
        if (
            core_match_ratio < 0.5
            and synonym_coverage < 0.3
            and len(query_keywords) > 1
        ):
            score *= 0.8  # Lighter penalty when no synonym coverage

        # Ensure strict 0.0-1.0 range
        return max(0.0, min(score, 1.0))

    def _highlight_text(
        self, text: str, query: str
    ) -> tuple[str, list[SearchHighlight]]:
        """
        Highlight query terms in text.

        Args:
            text: Text to highlight
            query: Search query

        Returns:
            Tuple of (highlighted_text, highlights_list)
        """
        if not text or not query:
            return text, []

        # Collect all match ranges first to avoid index shifting issues
        highlights: list[SearchHighlight] = []
        query_words = [w for w in query.lower().split() if len(w) >= 2]

        ranges: list[tuple[int, int, str]] = []
        for word in query_words:
            pattern = re.compile(re.escape(word), re.IGNORECASE)
            for match in pattern.finditer(text):
                ranges.append((match.start(), match.end(), match.group()))

        # Sort and merge overlapping ranges
        ranges.sort(key=lambda r: (r[0], r[1]))
        merged: list[tuple[int, int, str]] = []
        for start, end, snippet in ranges:
            if not merged:
                merged.append((start, end, snippet))
                continue
            last_start, last_end, last_snippet = merged[-1]
            if start <= last_end:  # overlap
                # extend end; keep original snippet of the new segment for highlight record granularity
                merged[-1] = (
                    last_start,
                    max(last_end, end),
                    text[last_start : max(last_end, end)],
                )
            else:
                merged.append((start, end, snippet))

        for start, end, snippet in merged:
            highlights.append(
                SearchHighlight(
                    field="content", snippet=snippet, start_pos=start, end_pos=end
                )
            )

        # Do not embed <mark> in server response to prevent broken tags in clients
        return text, highlights

    def _extract_section(self, content: dict, query: str) -> str | None:
        """
        Extract relevant section from content.

        Args:
            content: Content dictionary
            query: Search query

        Returns:
            Optional section name
        """
        if not content or not isinstance(content, dict):
            return None

        # Look for section information in content
        if "sections" in content:
            for section_name, section_content in content["sections"].items():
                if query.lower() in str(section_content).lower():
                    return section_name

        # Look for markdown headers
        raw_content = content.get("raw_content", "")
        if raw_content:
            lines = raw_content.split("\n")
            for line in lines:
                if line.startswith("#") and query.lower() in line.lower():
                    return line.strip("#").strip()

        return None

    async def fuzzy_search(
        self,
        db: Session,
        query: str,
        limit: int = 20,
        context_type: str | None = None,
        is_active: bool | None = None,
        workspace_id: str | None = None,
    ) -> SearchResponse:
        """
        Perform fuzzy search across contexts.

        Args:
            db: Database session
            query: Search query
            limit: Maximum number of results
            context_type: Filter by context type
            is_active: Filter by active status
            workspace_id: Filter by workspace ID

        Returns:
            SearchResponse with results and metadata
        """
        start_time = time.time()

        try:
            # Build filter conditions
            filters = []
            if context_type:
                filters.append(ContextDB.context_type == context_type)
            if is_active is not None:
                filters.append(ContextDB.is_active == is_active)

            # Try enhanced keyword-based search first, fallback to original if needed
            keywords = self._extract_keywords(query)

            # Use enhanced keyword-based search with tags support
            try:
                search_conditions = self._build_search_conditions(keywords)
                if search_conditions is None:
                    # Fallback to original if no conditions were built
                    search_conditions = or_(
                        func.lower(ContextDB.name).contains(query.lower()),
                        func.lower(ContextDB.description).contains(query.lower()),
                        func.lower(cast(ContextDB.content, String)).contains(
                            query.lower()
                        ),
                    )

            except Exception as e:
                logger.error(f"Enhanced search failed: {e}")
                # Fallback to original if enhanced search fails
                search_conditions = or_(
                    func.lower(ContextDB.name).contains(query.lower()),
                    func.lower(ContextDB.description).contains(query.lower()),
                    func.lower(cast(ContextDB.content, String)).contains(query.lower()),
                )

            # Perform database query with improved fuzzy search
            query_builder = db.query(ContextDB)

            # Apply workspace filter with JOIN if needed
            if workspace_id:
                query_builder = query_builder.join(
                    WorkspaceContextDB,
                    and_(
                        WorkspaceContextDB.context_id == ContextDB.id,
                        WorkspaceContextDB.workspace_id == workspace_id,
                    ),
                )

            # Apply filters first
            if filters:
                query_builder = query_builder.filter(and_(*filters))

            # Apply search conditions with proper SQLAlchemy execution
            try:
                db_contexts = query_builder.filter(search_conditions).limit(limit).all()
            except Exception as e:
                # Log the SQLAlchemy error and use fallback simple search
                # Note: Ensure proper logging framework is configured in production
                logger.warning(f"SQLAlchemy search error, using fallback: {e}")
                fallback_condition = or_(
                    func.lower(ContextDB.name).contains(query.lower()),
                    func.lower(ContextDB.description).contains(query.lower()),
                    func.lower(cast(ContextDB.content, String)).contains(query.lower()),
                )
                db_contexts = (
                    query_builder.filter(fallback_condition).limit(limit).all()
                )

            # Process and score results
            search_results = []
            for context in db_contexts:
                # Extract metadata and tags
                context_metadata = context.context_metadata or {}
                context_tags = context_metadata.get("tags", [])

                # Calculate relevance score with both original query and keywords
                name_score = self._calculate_relevance_score(
                    query, context.name or "", 1
                )

                # Add bonus for exact title matching (case-insensitive)
                if context.name and query.lower().strip() in context.name.lower():
                    name_score = min(name_score + 0.1, 1.0)  # Cap at 1.0
                desc_score = self._calculate_relevance_score(
                    query, context.description or "", 1
                )
                content_str = str(context.content or "")
                content_score = self._calculate_relevance_score(query, content_str, 1)

                # Calculate tags relevance score
                tags_str = " ".join(context_tags)
                tags_score = (
                    self._calculate_relevance_score(query, tags_str, 1)
                    if context_tags
                    else 0.0
                )

                # Enhanced scoring with synonym-aware keyword matching
                if keywords and len(keywords) > 1:
                    # Multi-keyword bonus scoring
                    keyword_name_matches = sum(
                        1
                        for kw in keywords
                        if kw.lower() in (context.name or "").lower()
                    )
                    keyword_desc_matches = sum(
                        1
                        for kw in keywords
                        if kw.lower() in (context.description or "").lower()
                    )
                    keyword_content_matches = sum(
                        1 for kw in keywords if kw.lower() in content_str.lower()
                    )

                    # Special bonus for synonym matches (prevent double counting)
                    original_words = query.strip().split()
                    synonym_matches_found = set()  # Track unique synonym matches

                    for orig_word in original_words:
                        synonyms = self._get_synonyms(orig_word.lower())
                        for synonym in synonyms:
                            if (
                                synonym.lower() in (context.name or "").lower()
                                or synonym.lower()
                                in (context.description or "").lower()
                                or synonym.lower() in content_str.lower()
                            ):
                                synonym_matches_found.add(synonym.lower())

                    # Calculate synonym bonus (max 0.1 to prevent overflow)
                    synonym_bonus = min(len(synonym_matches_found) * 0.05, 0.1)

                    # Bonus for multiple keyword matches (reduced to prevent overflow)
                    keyword_bonus = (
                        (
                            keyword_name_matches
                            + keyword_desc_matches
                            + keyword_content_matches
                        )
                        / (len(keywords) * 3)
                        * 0.1
                    )

                    # Combined score with tags included and strict 1.0 limit
                    base_score = (
                        name_score * 0.3
                        + desc_score * 0.25
                        + content_score * 0.25
                        + tags_score * 0.2
                    )
                    relevance_score = min(
                        base_score + keyword_bonus + synonym_bonus, 1.0
                    )
                else:
                    # Original scoring with tags included for single keyword or fallback with strict limit
                    relevance_score = min(
                        (
                            name_score * 0.3
                            + desc_score * 0.25
                            + content_score * 0.25
                            + tags_score * 0.2
                        ),
                        1.0,
                    )

                # Tag matching logic removed - frontend can calculate matched tags if needed

                # Extract highlights (do not embed HTML in text)
                _, name_highlights = self._highlight_text(context.name or "", query)
                _, desc_highlights = self._highlight_text(
                    context.description or "", query
                )

                # Combine highlights
                all_highlights = name_highlights + desc_highlights

                # Extract section
                section = self._extract_section(context.content, query)

                # Create search result with metadata including tags
                result = SearchResult(
                    id=str(context.id),
                    title=context.name or "",
                    description=context.description or "",
                    content_type=(
                        context.content.get("content_type", "text")
                        if isinstance(context.content, dict)
                        else "text"
                    ),
                    section=section,
                    highlights=all_highlights,
                    relevance_score=relevance_score,
                    context_type=context.context_type,
                    version=context.version,
                    token_count=context.token_count or 0,
                    created_at=context.created_at,
                    updated_at=context.updated_at,
                    # Complete metadata including tags
                    metadata=context_metadata,
                    embedding_status=self._normalize_embedding_status(
                        getattr(context, "embedding_status", None)
                    ),
                    embedding_error=getattr(context, "embedding_error", None),
                )

                search_results.append(result)

            # Apply adaptive minimum relevance threshold based on query complexity
            min_relevance_threshold = self._calculate_adaptive_threshold(
                query, search_results
            )
            filtered_results = [
                r
                for r in search_results
                if r.relevance_score >= min_relevance_threshold
            ]

            # Sort by relevance score (descending)
            filtered_results.sort(key=lambda x: x.relevance_score, reverse=True)

            # Calculate response time
            response_time_ms = (time.time() - start_time) * 1000

            return SearchResponse(
                results=filtered_results,
                total_count=len(filtered_results),
                query=query,
                response_time_ms=response_time_ms,
                success=True,
            )

        except Exception as e:
            response_time_ms = (time.time() - start_time) * 1000

            return SearchResponse(
                results=[],
                total_count=0,
                query=query,
                response_time_ms=response_time_ms,
                success=False,
                error_message=str(e),
            )

    def _calculate_adaptive_threshold(self, query: str, results: list) -> float:
        """
        Calculate adaptive relevance threshold based on query complexity and result distribution.

        Args:
            query: Search query string
            results: List of search results with relevance scores

        Returns:
            float: Adaptive threshold between 0.1 and 0.5
        """
        if not results:
            return 0.1  # Default minimum threshold

        # 1. Query complexity analysis
        query_words = query.strip().split()
        query_complexity = 0.0

        # Simple queries (1-2 words) -> higher threshold for quality
        if len(query_words) <= 2:
            query_complexity = 0.8  # Simple query
        # Medium queries (3-4 words) -> moderate threshold
        elif len(query_words) <= 4:
            query_complexity = 0.5  # Medium query
        # Complex queries (5+ words) -> lower threshold for coverage
        else:
            query_complexity = 0.2  # Complex query

        # 2. Bonus for technical terms (Korean-English mixed)
        has_mixed_language = any(
            any(ord(char) >= 0xAC00 and ord(char) <= 0xD7AF for char in word)
            and any(char.isalpha() and ord(char) < 128 for char in word)
            for word in query_words
        )
        if has_mixed_language:
            query_complexity -= 0.1  # Lower threshold for mixed language queries

        # 3. Result score distribution analysis
        scores = [r.relevance_score for r in results if hasattr(r, "relevance_score")]
        if not scores:
            return 0.25  # Default threshold

        scores.sort(reverse=True)

        # Calculate score distribution metrics
        max_score = max(scores)
        avg_score = sum(scores) / len(scores)

        # 4. Adaptive threshold calculation
        base_threshold = 0.25  # Base threshold

        # Adjust based on query complexity
        if query_complexity >= 0.7:  # Simple queries
            # Moderate threshold for better quality (reduced from 0.15 to 0.05)
            threshold = min(base_threshold + 0.05, 0.4)
        elif query_complexity >= 0.4:  # Medium queries
            # Moderate threshold
            threshold = base_threshold
        else:  # Complex queries
            # Lower threshold for better coverage
            threshold = max(base_threshold - 0.1, 0.1)

        # 5. Adjust based on result quality
        if max_score >= 0.8:
            # High quality results available, can be more selective
            threshold = min(threshold + 0.05, 0.5)
        elif avg_score <= 0.3:
            # Generally low quality results, lower threshold for coverage
            threshold = max(threshold - 0.1, 0.1)

        # 6. Ensure reasonable bounds
        return max(0.1, min(threshold, 0.5))


# Create service instance
search_service = SearchService()
