"""
LlamaIndex-based RAG service with PGVector backend.

This service connects to the same PostgreSQL (Supabase) instance used by the app
and stores embeddings in a dedicated table via LlamaIndex's PGVectorStore.

Design goals
- Lazy, fail-safe import of LlamaIndex libs (service degrades gracefully if missing)
- Background-friendly methods for dynamic embedding on context creation
- Flexible metadata driven: looks for markdown file paths in context metadata
"""

from __future__ import annotations

import json
import logging
import os
from collections import defaultdict
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from sqlalchemy import create_engine, text
from sqlalchemy.engine.url import make_url

logger = logging.getLogger(__name__)

# Try to load central app settings (reads .env via pydantic-settings)
try:
    from app.core.config import settings as app_settings
except Exception:
    app_settings = None


# Optional imports — handled gracefully if not installed
try:
    from llama_index.core import (
        Document,
        Settings,
        SimpleDirectoryReader,
        StorageContext,
        VectorStoreIndex,
    )
    from llama_index.embeddings.openai import OpenAIEmbedding
    from llama_index.vector_stores.postgres import PGVectorStore

    LLAMA_OK = True
except Exception as e:  # pragma: no cover - environment dependent
    LLAMA_OK = False
    logger.info("LlamaIndex not available: %s", e)


@dataclass
class RagConfig:
    pg_table: str = os.getenv("RAG_PG_TABLE_NAME", "llamaindex_embeddings")
    pg_schema: str = os.getenv("RAG_PG_SCHEMA_NAME", "public")
    embed_model: str = os.getenv("RAG_EMBED_MODEL", "text-embedding-3-small")
    openai_api_key: str | None = (
        app_settings.OPENAI_API_KEY if app_settings else None
    ) or os.getenv("OPENAI_API_KEY")
    db_url: str | None = (
        app_settings.DATABASE_URL if app_settings else None
    ) or os.getenv("DATABASE_URL")
    rag_pg_database_url: str | None = os.getenv("RAG_PG_DATABASE_URL")

    # Derive embed_dim from the model choice
    @property
    def embed_dim(self) -> int:
        return 1536 if self.embed_model.endswith("-small") else 3072


class LlamaIndexRAGService:
    """Encapsulates LlamaIndex + PGVectorStore operations."""

    def __init__(self) -> None:
        self._config = RagConfig()
        self._vector_store = None
        self._index = None
        # Connection used by PGVectorStore (embeddings DB)
        self._db_url: str | None = None
        # Application DB URL for relational lookups (contexts/workspaces/projects)
        self._app_db_url: str | None = self._config.db_url

    # ------------- Public API -------------
    def ready(self) -> bool:
        """Return True if service has required deps and config."""
        if not LLAMA_OK:
            return False
        if not self._config.openai_api_key:
            logger.warning("OPENAI_API_KEY not set; RAG disabled")
            return False
        return True

    def resolve_markdown_paths(self, raw_paths: list[str]) -> list[str]:
        """Resolve file or directory paths to a list of .md markdown files.

        - Accepts files or directories; recurses directories for .md
        - Skips non-existing paths
        - Returns absolute paths as strings
        """
        results: list[str] = []
        for p in raw_paths or []:
            try:
                path = Path(p).expanduser().resolve()
            except Exception:
                logger.warning("Invalid path skipped: %s", p)
                continue

            if path.is_file() and path.suffix.lower() in {".md", ".markdown"}:
                results.append(str(path))
            elif path.is_dir():
                for f in path.rglob("*.md"):
                    results.append(str(f.resolve()))
                for f in path.rglob("*.markdown"):
                    results.append(str(f.resolve()))
            else:
                logger.info("Path does not exist or not markdown: %s", path)

        # De-duplicate while preserving order
        seen = set()
        unique = []
        for f in results:
            if f not in seen:
                unique.append(f)
                seen.add(f)
        return unique

    async def embed_for_context(self, *, context: dict[str, Any]) -> None:
        """Background-friendly method to embed markdown files based on context metadata.

        Expects keys in context:
        - id, name, metadata
        Looks for markdown paths in:
        - metadata["rag"]["markdown_paths"] (preferred)
        - metadata["markdown_paths"] (fallback)
        - metadata["file_paths"] (fallback)
        Optional metadata:
        - workspace: metadata["rag"]["workspace"] or metadata["workspace"]
        - project: metadata["rag"]["project"] or metadata["project"]
        """
        if not self.ready():
            # Visible diagnostic: logger may be muted under uvicorn defaults
            print(
                f"[RAG] Not ready: llamaindex={'OK' if LLAMA_OK else 'MISSING'}, "
                f"openai_key={'SET' if bool(self._config.openai_api_key) else 'MISSING'}"
            )
            return

        md_paths: list[str] = []
        workspace: str | None = None
        project: str | None = None

        meta = (context or {}).get("metadata") or {}
        rag_meta = meta.get("rag") or {}

        candidates = (
            rag_meta.get("markdown_paths")
            or meta.get("markdown_paths")
            or meta.get("file_paths")
        )
        if isinstance(candidates, list):
            md_paths = self.resolve_markdown_paths([str(x) for x in candidates])

        workspace = rag_meta.get("workspace") or meta.get("workspace")
        project = rag_meta.get("project") or meta.get("project")

        self._ensure_connected()
        if not self._vector_store:  # pragma: no cover - safety
            return

        # If workspace/project weren't provided via metadata, try resolving
        # from DB relationships based on context_id (workspace_contexts/project_contexts)
        try:
            cid = str(context.get("id")) if context and context.get("id") else None
            # Prefer app DB for relational lookups; fallback to vector DB if needed
            db_for_mapping = self._app_db_url or self._db_url
            if cid and (workspace is None or project is None) and db_for_mapping:
                ws_id, prj_id = self._resolve_workspace_project_ids(db_for_mapping, cid)
                if workspace is None:
                    workspace = ws_id
                if project is None:
                    project = prj_id
        except Exception as e:  # pragma: no cover - best-effort enrichment
            logger.warning("Failed to resolve workspace/project for context: %s", e)

        # 프로젝트가 없으면 null 대신 문자열 "none"으로 강제 설정
        if project is None or (isinstance(project, str) and not project.strip()):
            project = "none"

        # Prepare docs with base metadata
        base_metadata = {
            "context_id": str(context.get("id")) if context.get("id") else None,
            "context_name": context.get("name"),
            "workspace": workspace,
            "project": project,
        }
        extra_metadata = meta.get("extra_metadata") or {}
        if isinstance(extra_metadata, dict):
            base_metadata.update(
                {k: v for k, v in extra_metadata.items() if k not in base_metadata}
            )

        docs: list[Document] = []
        # From markdown file paths
        docs.extend(self._load_markdown_documents(md_paths, base_metadata))
        # From in-memory context content
        content_text = self._extract_content_text(context.get("content"))
        if content_text:
            try:
                d = Document(text=content_text)
                d.metadata.update({**base_metadata, "source": "context_content"})
                docs.append(d)
            except Exception as e:  # pragma: no cover - env dependent
                logger.warning("Failed to create document from context content: %s", e)

        if not docs:
            logger.info("No documents to embed (context=%s)", context.get("id"))
            return

        storage_context = StorageContext.from_defaults(vector_store=self._vector_store)
        if self._index is None:
            self._index = VectorStoreIndex.from_documents(
                docs, storage_context=storage_context
            )
            logger.info("Created new vector index with %d docs", len(docs))
        else:
            for d in docs:
                self._index.insert(d)
            logger.info("Inserted %d docs into existing index", len(docs))

        # Ensure relational column mirrors metadata.context_id for efficient filtering
        try:
            if getattr(self, "_db_url", None) and base_metadata.get("context_id"):
                self._sync_context_id_for_value(
                    self._db_url, str(base_metadata["context_id"])
                )
        except Exception as e:  # pragma: no cover
            logger.warning("Failed to sync context_id column: %s", e)

    async def update_embedding_metadata_for_context(
        self, *, context: dict[str, Any]
    ) -> int:
        """Update only the metadata fields (workspace/project) for existing embeddings.

        - Does NOT re-embed; only patches JSON metadata in data_<table> rows
        - Resolves workspace/project using same precedence as embedding:
          metadata.rag.* -> metadata.* -> DB mapping
        Returns number of rows updated.
        """
        try:
            cid = str(context.get("id")) if context and context.get("id") else None
            if not cid:
                return 0

            meta = (context or {}).get("metadata") or {}
            rag_meta = meta.get("rag") or {}

            workspace: str | None = rag_meta.get("workspace") or meta.get(
                "workspace"
            )
            project: str | None = rag_meta.get("project") or meta.get("project")

            # Resolve via DB mapping if still missing
            db_for_mapping = self._app_db_url or self._db_url
            if (workspace is None or project is None) and db_for_mapping:
                ws_id, prj_id = self._resolve_workspace_project_ids(db_for_mapping, cid)
                if workspace is None:
                    workspace = ws_id
                if project is None:
                    project = prj_id

            # 프로젝트가 없으면 null 대신 문자열 "none"으로 강제 설정
            if project is None or (isinstance(project, str) and not project.strip()):
                project = "none"

            # Connect to vector store DB to patch rows
            self._ensure_connected()
            if not self._db_url:
                return 0

            updates: dict[str, Any] = {
                "workspace": workspace,
                "project": project,
            }
            return self._patch_vector_metadata(self._db_url, cid, updates)
        except Exception as e:  # pragma: no cover - best-effort
            logger.warning("Failed to update embedding metadata for context: %s", e)
            return 0

    # ------------- Internals -------------
    def _extract_content_text(self, content: Any) -> str | None:
        """Extract raw text/markdown from context.content which can be str or dict."""
        if content is None:
            return None
        if isinstance(content, str):
            return content
        if isinstance(content, dict):
            for key in ("text", "raw_content", "markdown"):
                val = content.get(key)
                if isinstance(val, str) and val.strip():
                    return val
        return None

    def _load_markdown_documents(
        self, paths: list[str], base_metadata: dict[str, Any]
    ) -> list[Any]:
        """Load markdown documents via SimpleDirectoryReader and attach metadata."""
        if not paths:
            return []
        all_docs: list[Document] = []
        for p in paths:
            try:
                reader = SimpleDirectoryReader(input_files=[p])
                docs = reader.load_data()
                for d in docs:
                    d.metadata.update(
                        {k: v for k, v in base_metadata.items() if v is not None}
                    )
                all_docs.extend(docs)
            except Exception as e:  # pragma: no cover - IO dependent
                logger.warning("Failed to load markdown file %s: %s", p, e)
        return all_docs

    def _ensure_connected(self) -> None:
        """Ensure OpenAI + vector store configured and connected."""
        if not self.ready():
            return

        # Configure embeddings
        Settings.embed_model = OpenAIEmbedding(model=self._config.embed_model)

        # Derive connection details (prefer dedicated RAG URL)
        db_url_env = self._config.rag_pg_database_url or self._config.db_url
        if not db_url_env:
            logger.error(
                "RAG_PG_DATABASE_URL/DATABASE_URL not set; cannot connect PGVector"
            )
            print("[RAG] No database URL found (RAG_PG_DATABASE_URL/DATABASE_URL)")
            return

        try:
            url = make_url(db_url_env)
        except Exception as e:  # pragma: no cover - config dependent
            logger.error("Invalid DATABASE_URL: %s", e)
            print(f"[RAG] Invalid DB URL: {e}")
            return

        try:
            # Add connection pool settings for better reliability
            connection_params = {
                "database": url.database or "postgres",
                "host": url.host or "localhost",
                "password": url.password or "",
                "port": int(url.port or 5432),
                "user": url.username or "postgres",
                "table_name": self._config.pg_table,
                "embed_dim": self._config.embed_dim,
                "schema_name": self._config.pg_schema,
            }

            self._vector_store = PGVectorStore.from_params(**connection_params)
            self._db_url = db_url_env
            # Make sure auxiliary relational column exists (best-effort)
            try:
                self._ensure_context_id_column(self._db_url)
            except Exception as ddl_err:  # pragma: no cover
                logger.warning("Failed to ensure context_id column: %s", ddl_err)
        except Exception as e:  # pragma: no cover - connectivity dependent
            logger.error("Failed to connect PGVectorStore: %s", e)
            print(f"[RAG] Failed to connect PGVectorStore: {e}")
            self._vector_store = None

    def _ensure_context_id_column(self, db_url: str) -> None:
        """Ensure context_id column on data_<table>, with resilient backfill and indexing.

        - Skips if data table doesn't exist yet (first insert pending)
        - Detects JSON column by type (json/jsonb) and prefers names 'metadata_json' or 'metadata'
        - Executes DDL/updates in separate transactions to avoid rollback chaining
        """
        engine = create_engine(db_url, pool_pre_ping=True)
        base = self._config.pg_table
        data_table = f"data_{base}"
        schema = self._config.pg_schema

        # 1) Table exists?
        with engine.begin() as conn:
            tbl_exists = (
                conn.execute(
                    text(
                        """
                SELECT 1
                FROM information_schema.tables
                WHERE table_schema = :schema AND table_name = :table
                """
                    ),
                    {"schema": schema, "table": data_table},
                ).scalar()
                is not None
            )
        if not tbl_exists:
            return

        # 2) Add column if missing (separate transaction)
        with engine.begin() as conn:
            conn.execute(
                text(
                    f'ALTER TABLE "{schema}"."{data_table}" ADD COLUMN IF NOT EXISTS context_id uuid'
                )
            )

        # 3) Detect metadata JSON column
        with engine.begin() as conn:
            col = conn.execute(
                text(
                    """
                SELECT column_name
                FROM information_schema.columns
                WHERE table_schema = :schema AND table_name = :table
                  AND (data_type = 'json' OR data_type = 'jsonb')
                ORDER BY CASE WHEN column_name IN ('metadata_json','metadata') THEN 0 ELSE 1 END
                LIMIT 1
                """
                ),
                {"schema": schema, "table": data_table},
            ).scalar()
        if not col:
            # No JSON column found; nothing to backfill
            return
        metadata_col = col

        # 4) Backfill from JSON (separate transaction)
        with engine.begin() as conn:
            conn.execute(
                text(
                    f'UPDATE "{schema}"."{data_table}" '
                    f"SET context_id = NULLIF((\"{metadata_col}\"->>'context_id'), '')::uuid "
                    f"WHERE context_id IS NULL AND (\"{metadata_col}\"->>'context_id') IS NOT NULL"
                )
            )

        # 5) Create index if missing (separate transaction)
        with engine.begin() as conn:
            conn.execute(
                text(
                    f'CREATE INDEX IF NOT EXISTS idx_{data_table}_context_id ON "{schema}"."{data_table}" (context_id)'
                )
            )

    def _data_table_name(self) -> str:
        return f"data_{self._config.pg_table}"

    def _resolve_workspace_project_ids(
        self, db_url: str, context_id: str
    ) -> tuple[str | None, str | None]:
        """Resolve first workspace_id and project_id mapped to the context.

        Returns (workspace_id, project_id) as strings or (None, None) if not found.
        """
        engine = create_engine(db_url, pool_pre_ping=True)
        ws_id: str | None = None
        prj_id: str | None = None
        schema = self._config.pg_schema

        # Resolve workspace_id
        try:
            with engine.begin() as conn:
                ws_id = conn.execute(
                    text(
                        """
                        SELECT workspace_id::text
                        FROM """
                        + f'"{schema}"."workspace_contexts"'
                        + """
                        WHERE context_id = :cid
                        ORDER BY created_at ASC
                        LIMIT 1
                        """
                    ),
                    {"cid": context_id},
                ).scalar()
        except Exception:
            # Best-effort; continue without raising
            ws_id = None

        # Resolve project_id
        try:
            with engine.begin() as conn:
                prj_id = conn.execute(
                    text(
                        """
                        SELECT project_id::text
                        FROM """
                        + f'"{schema}"."project_contexts"'
                        + """
                        WHERE context_id = :cid
                        ORDER BY created_at ASC
                        LIMIT 1
                        """
                    ),
                    {"cid": context_id},
                ).scalar()
        except Exception:
            prj_id = None

        return ws_id, prj_id

    def _detect_metadata_json_column(
        self, engine, schema: str, data_table: str
    ) -> str | None:
        with engine.begin() as conn:
            col = conn.execute(
                text(
                    """
                SELECT column_name
                FROM information_schema.columns
                WHERE table_schema = :schema AND table_name = :table
                  AND (data_type = 'json' OR data_type = 'jsonb')
                ORDER BY CASE WHEN column_name IN ('metadata_json','metadata') THEN 0 ELSE 1 END
                LIMIT 1
                """
                ),
                {"schema": schema, "table": data_table},
            ).scalar()
        return col

    def _has_rel_context_id(self, engine, schema: str, data_table: str) -> bool:
        with engine.begin() as conn:
            exists = (
                conn.execute(
                    text(
                        """
                SELECT 1
                FROM information_schema.columns
                WHERE table_schema = :schema AND table_name = :table AND column_name = 'context_id'
                """
                    ),
                    {"schema": schema, "table": data_table},
                ).scalar()
                is not None
            )
        return bool(exists)

    def _patch_vector_metadata(
        self, db_url: str, context_id: str, updates: dict[str, Any]
    ) -> int:
        """Patch JSON metadata for all embedding rows for a given context.

        - Merges provided key-values into the JSON column
        - Uses relational context_id column when available; otherwise falls back to JSON filter
        Returns number of rows updated.
        """
        # Ignore None values to avoid overwriting existing JSON fields with null
        non_null_updates = {k: v for k, v in updates.items() if v is not None}
        if not non_null_updates:
            return 0

        engine = create_engine(db_url, pool_pre_ping=True)
        schema = self._config.pg_schema
        data_table = self._data_table_name()

        md_col = self._detect_metadata_json_column(engine, schema, data_table)
        if not md_col:
            return 0

        # Build patch JSON (string) to merge
        patch_json = json.dumps(non_null_updates)

        # Choose filter based on presence of relational column
        use_rel = self._has_rel_context_id(engine, schema, data_table)

        with engine.begin() as conn:
            if use_rel:
                sql = (
                    f'UPDATE "{schema}"."{data_table}" '
                    f'SET "{md_col}" = COALESCE("{md_col}"::jsonb, '
                    + "'{}'::jsonb"
                    + ") || :patch::jsonb "
                    "WHERE context_id = :cid::uuid"
                )
                result = conn.execute(
                    text(sql), {"patch": patch_json, "cid": context_id}
                )
            else:
                sql = (
                    f'UPDATE "{schema}"."{data_table}" '
                    f'SET "{md_col}" = COALESCE("{md_col}"::jsonb, '
                    + "'{}'::jsonb"
                    + ") || :patch::jsonb "
                    f"WHERE (\"{md_col}\"->>'context_id') = :cid"
                )
                result = conn.execute(
                    text(sql), {"patch": patch_json, "cid": context_id}
                )

        # Return number of affected rows
        return int(getattr(result, "rowcount", 0) or 0)

    async def delete_embeddings_by_context_id(self, context_id: str) -> int:
        """Delete all embedding rows for a given context_id from data_<table>."""
        if not context_id:
            return 0
        self._ensure_connected()
        if not self._db_url:
            return 0

        engine = create_engine(self._db_url, pool_pre_ping=True)
        data_table = self._data_table_name()
        schema = self._config.pg_schema
        with engine.begin() as conn:
            result = conn.execute(
                text(f'DELETE FROM "{schema}"."{data_table}" WHERE context_id = :cid'),
                {"cid": context_id},
            )
            deleted = getattr(result, "rowcount", 0) or 0
        # Reset in-memory index to avoid stale state
        self._index = None
        logger.info("Deleted %d embedding rows for context_id=%s", deleted, context_id)
        if deleted > 0:
            print(f"[RAG] Deleted {deleted} embeddings for context {context_id}")
        return deleted

    async def reembed_context(self, *, context: dict[str, Any]) -> None:
        """Delete existing embeddings for context, then embed fresh from content/paths."""
        cid = str(context.get("id")) if context and context.get("id") else None
        if not cid:
            return
        try:
            await self.delete_embeddings_by_context_id(cid)
        except Exception as e:  # pragma: no cover
            logger.warning("Failed deleting embeddings for reembed: %s", e)
        # Ensure a clean index instance
        self._index = None
        await self.embed_for_context(context=context)

    def _build_metadata_filters(
        self,
        workspace: str,
        project: str | None = None,
        context_type: str | None = None,
        tags: list[str] | None = None,
        date_range: dict[str, str] | None = None,
    ) -> Any:
        """
        다양한 조건에 대한 메타데이터 필터를 구성합니다.

        Args:
            workspace: 워크스페이스 ID (필수)
            project: 프로젝트 ID (선택적)
            context_type: 컨텍스트 타입 (선택적)
            tags: 태그 목록 (선택적)
            date_range: 날짜 범위 {"start": "2024-01-01", "end": "2024-12-31"} (선택적)

        Returns:
            MetadataFilters: 구성된 메타데이터 필터 객체
        """
        from llama_index.core.vector_stores.types import (
            FilterOperator,
            MetadataFilter,
            MetadataFilters,
        )

        filters = []

        # 필수 필터: workspace
        filters.append(
            MetadataFilter(key="workspace", value=workspace, operator=FilterOperator.EQ)
        )

        # 선택적 필터들
        if project:
            filters.append(
                MetadataFilter(key="project", value=project, operator=FilterOperator.EQ)
            )

        if context_type:
            filters.append(
                MetadataFilter(
                    key="context_type", value=context_type, operator=FilterOperator.EQ
                )
            )

        if tags:
            # 태그는 OR 조건으로 처리 (하나라도 매치되면 포함)
            for tag in tags:
                filters.append(
                    MetadataFilter(
                        key="tags", value=tag, operator=FilterOperator.CONTAINS
                    )
                )

        if date_range:
            if date_range.get("start"):
                filters.append(
                    MetadataFilter(
                        key="created_at",
                        value=date_range["start"],
                        operator=FilterOperator.GTE,
                    )
                )
            if date_range.get("end"):
                filters.append(
                    MetadataFilter(
                        key="created_at",
                        value=date_range["end"],
                        operator=FilterOperator.LTE,
                    )
                )

        return MetadataFilters(filters=filters)

    async def search_with_filters(
        self,
        query: str,
        workspace: str,  # workspace is required
        project: str | None = None,  # project is optional
        limit: int = 20,
        context_type: str | None = None,
        tags: list[str] | None = None,
        date_range: dict[str, str] | None = None,
        per_item_format: bool = True,
    ) -> list[dict[str, Any]]:
        """
        고급 메타데이터 필터를 적용한 LlamaIndex 검색

        Args:
            query: 검색 쿼리
            workspace: 워크스페이스 필터 (필수)
            project: 프로젝트 필터 (선택적)
            limit: 결과 제한
            context_type: 컨텍스트 타입 필터 (선택적)
            tags: 태그 목록 필터 (선택적)
            date_range: 날짜 범위 필터 (선택적)

        Returns:
            검색 결과 리스트 (context uuid 포함)

        Examples:
            # 기본 검색 (워크스페이스만)
            results = await service.search_with_filters(
                query="API 문서",
                workspace="workspace-123"
            )

            # 프로젝트 필터 추가
            results = await service.search_with_filters(
                query="인증 모듈",
                workspace="workspace-123",
                project="project-456"
            )

            # 태그 필터 추가
            results = await service.search_with_filters(
                query="데이터베이스",
                workspace="workspace-123",
                tags=["database", "sql"]
            )

            # 날짜 범위 필터 추가
            results = await service.search_with_filters(
                query="최신 업데이트",
                workspace="workspace-123",
                date_range={"start": "2024-01-01", "end": "2024-12-31"}
            )
        """
        if not self.ready():
            logger.warning("RAG service not ready")
            return []

        self._ensure_connected()
        if not self._index:
            # 인덱스가 없으면 기존 벡터 스토어에서 로드 시도
            try:
                if self._vector_store:
                    storage_context = StorageContext.from_defaults(
                        vector_store=self._vector_store
                    )
                    self._index = VectorStoreIndex.from_vector_store(
                        self._vector_store, storage_context=storage_context
                    )
                else:
                    logger.warning("No vector store available")
                    return []
            except Exception as e:
                logger.error("Failed to load index from vector store: %s", e)
                return []

        # 검색 쿼리 구성 (필터 조건을 포함한 컨텍스트 제공)
        search_context = [
            f"워크스페이스: {workspace}"
        ]  # workspace는 필수이므로 항상 포함
        if project:
            search_context.append(f"프로젝트: {project}")

        enhanced_query = f"{query}\n\n검색 범위: {', '.join(search_context)}"

        # PostgreSQL 연결 오류에 대한 재시도 로직
        max_retries = 2
        for attempt in range(max_retries + 1):
            try:
                # 고급 메타데이터 필터 구성 (헬퍼 메서드 사용)
                metadata_filters = self._build_metadata_filters(
                    workspace=workspace,
                    project=project,
                    context_type=context_type,
                    tags=tags,
                    date_range=date_range,
                )

                # LlamaIndex 검색 수행 (고급 메타데이터 필터 적용)
                query_engine = self._index.as_query_engine(
                    similarity_top_k=limit * 2,  # 필터링을 고려해 더 많은 결과 요청
                    response_mode="compact",
                    filters=metadata_filters,  # 고급 메타데이터 필터 적용
                )

                response = query_engine.query(enhanced_query)

                # 결과 파싱 및 context uuid 추출 (메타데이터 필터가 이미 적용됨)
                results = []
                if response and hasattr(response, "source_nodes"):
                    for node in response.source_nodes:
                        # 메타데이터 필터가 이미 적용되었으므로 추가 필터링 불필요
                        # per_item_format=False 인 경우, 순수 스니펫만 반환 (포맷 미적용)
                        if per_item_format:
                            formatted_content = self._format_content_with_reference(
                                node
                            )
                        else:
                            formatted_content = self._snippet(node.text)

                        result = {
                            "content": formatted_content,
                            "context_uuid": node.metadata.get("context_id"),
                            "context_name": node.metadata.get("context_name"),
                            "workspace": node.metadata.get("workspace"),
                            "project": node.metadata.get("project"),
                            "similarity_score": getattr(node, "score", 0.0),
                            "source": node.metadata.get("source", "unknown"),
                        }
                        results.append(result)

                        # limit에 도달하면 중단
                        if len(results) >= limit:
                            break

                logger.info(
                    "LlamaIndex search returned %d results for query: %s",
                    len(results),
                    query,
                )
                return results  # 성공시 결과 반환

            except Exception as e:
                error_msg = str(e).lower()
                is_connection_error = any(
                    phrase in error_msg
                    for phrase in [
                        "server closed the connection",
                        "connection unexpectedly closed",
                        "operational error",
                        "psycopg2.operationalerror",
                    ]
                )

                if is_connection_error and attempt < max_retries:
                    logger.warning(
                        f"PostgreSQL connection error (attempt {attempt + 1}/{max_retries + 1}): {e}"
                    )
                    # 연결 재생성
                    try:
                        self._vector_store = None
                        self._index = None
                        self._ensure_connected()
                        if self._vector_store:
                            storage_context = StorageContext.from_defaults(
                                vector_store=self._vector_store
                            )
                            self._index = VectorStoreIndex.from_vector_store(
                                self._vector_store, storage_context=storage_context
                            )
                        continue  # 재시도
                    except Exception as reconnect_error:
                        logger.error(
                            f"Failed to reconnect on attempt {attempt + 1}: {reconnect_error}"
                        )
                        if attempt == max_retries:
                            raise e
                else:
                    # 연결 오류가 아니거나 재시도 횟수 초과
                    raise e

        # 모든 재시도가 실패한 경우
        logger.error("LlamaIndex search failed after all retries")
        return []

    def _format_content_with_reference(self, node: Any) -> str:
        """
        검색 결과를 MCP 워크플로우 가이드 포맷으로 포맷팅합니다.

        search-context (1단계) → get-context (2단계) 워크플로우를 유도하는 형태로 출력

        Args:
            node: LlamaIndex source node

        Returns:
            MCP 워크플로우 가이드가 포함된 포맷팅된 콘텐츠
        """
        # 기본 내용 (500자 제한)
        content = self._snippet(node.text)

        # 메타데이터에서 필요한 정보 추출
        context_uuid = node.metadata.get("context_id")
        context_name = node.metadata.get("context_name", "Unknown Context")

        # 웹 도메인 가져오기 (환경변수 또는 기본값)
        web_domain = (app_settings.WEB_DOMAIN if app_settings else None) or os.getenv(
            "WEB_DOMAIN", "http://localhost:3000"
        )

        # MCP 워크플로우 가이드 포맷 생성
        workflow_section = "\n\n---\n\n**📚 컨텍스트 정보**\n"

        if context_uuid:
            workflow_section += f"- **컨텍스트 주제**: {context_name}\n"
            workflow_section += f"- **Context ID**: `{context_uuid}`\n"
            workflow_section += (
                f"- **상세 조회 링크**: {web_domain}/context/{context_uuid}\n"
            )

            # MCP 워크플로우 다음 단계 안내
            workflow_section += "\n**🚀 다음 단계**\n"
            workflow_section += (
                "이 컨텍스트의 전체 내용을 AI 작업에 활용하시겠습니까?\n\n"
            )
            workflow_section += "```mcp-tool\n"
            workflow_section += f'get-context(context_id="{context_uuid}")\n'
            workflow_section += "```\n"
            workflow_section += (
                "위 MCP 도구를 사용하여 상세 컨텍스트를 조회할 수 있습니다."
            )
        else:
            workflow_section += "\n**⚠️ 안내**: 관련된 컨텍스트를 찾지 못했습니다."

        return content + workflow_section

    def _snippet(self, text: str, limit: int = 500) -> str:
        """긴 텍스트를 지정 길이로 안전하게 자릅니다."""
        if not isinstance(text, str):
            return ""
        text = text.strip()
        if len(text) <= limit:
            return text
        return text[:limit] + "..."

    def aggregate_format_results(
        self,
        results: list[dict[str, Any]],
        *,
        query: str | None = None,
        workspace: str | None = None,
        project: str | None = None,
        max_snippets_per_context: int = 2,
    ) -> str:
        """
        검색 결과 리스트를 한 번에 집계하여 단일 포맷으로 변환합니다.

        - 입력은 search_with_filters(..., per_item_format=False)로 얻은 순수 결과 리스트를 기대합니다.
        - 컨텍스트(ID)별로 그룹핑하여 상위 N개 스니펫만 포함합니다.
        - MCP 워크플로우 가이드는 컨텍스트 섹션마다 한 번만 표기합니다.
        """
        if not results:
            return "검색 결과가 없습니다."

        web_domain = (app_settings.WEB_DOMAIN if app_settings else None) or os.getenv(
            "WEB_DOMAIN", "http://localhost:3000"
        )

        # 헤더 구성
        header_lines = []
        if query:
            header_lines.append(f"### 🔎 검색 질의: {query}")
        scope_bits = []
        if workspace:
            scope_bits.append(f"워크스페이스: {workspace}")
        if project:
            scope_bits.append(f"프로젝트: {project}")
        if scope_bits:
            header_lines.append("검색 범위: " + ", ".join(scope_bits))
        header = "\n".join(header_lines)

        # 컨텍스트 기준 그룹핑
        groups: dict[str | None, list[dict[str, Any]]] = defaultdict(list)
        for r in results:
            groups[r.get("context_uuid")].append(r)

        # 각 그룹 내에서 score 기반 상위 스니펫만 선택
        sections: list[str] = []
        for ctx_id, items in groups.items():
            # 유사도 점수 내림차순 정렬
            items_sorted = sorted(
                items, key=lambda x: x.get("similarity_score") or 0, reverse=True
            )
            top_items = items_sorted[:max_snippets_per_context]

            context_name = (
                top_items[0].get("context_name") if top_items else None
            ) or "Unknown Context"
            section_lines: list[str] = []
            section_lines.append("\n---\n")
            section_lines.append("**📚 컨텍스트 정보**")
            section_lines.append(f"- **제목**: {context_name}")
            if ctx_id:
                section_lines.append(f"- **Context ID**: `{ctx_id}`")
                section_lines.append(f"- **링크**: {web_domain}/context/{ctx_id}")
            else:
                section_lines.append("- **Context ID**: 정보 없음")
                section_lines.append("- **링크**: 정보 없음")

            # 스니펫 목록
            section_lines.append("\n**✂️ 스니펫**")
            for it in top_items:
                snippet = self._snippet(it.get("content", ""))
                section_lines.append(f"- {snippet}")

            # 다음 단계 (컨텍스트가 있는 경우에만)
            if ctx_id:
                section_lines.append("\n**🚀 다음 단계**")
                section_lines.append(
                    "이 컨텍스트의 전체 내용을 AI 작업에 활용하시겠습니까?\n"
                )
                section_lines.append("```mcp-tool")
                section_lines.append(f'get-context(context_id="{ctx_id}")')
                section_lines.append("```")
                section_lines.append(
                    "위 MCP 도구를 사용하여 상세 컨텍스트를 조회할 수 있습니다."
                )

            sections.append("\n".join(section_lines))

        blocks = [header] if header else []
        blocks.extend(sections)
        return "\n\n".join([b for b in blocks if b])

    def _sync_context_id_for_value(self, db_url: str, context_id: str) -> None:
        """Populate context_id for matching rows on data_<table>, robust to schema variants."""
        engine = create_engine(db_url, pool_pre_ping=True)
        base = self._config.pg_table
        data_table = f"data_{base}"
        schema = self._config.pg_schema

        # Ensure column exists first
        self._ensure_context_id_column(db_url)

        # Detect JSON column
        with engine.begin() as conn:
            col = conn.execute(
                text(
                    """
                SELECT column_name
                FROM information_schema.columns
                WHERE table_schema = :schema AND table_name = :table
                  AND (data_type = 'json' OR data_type = 'jsonb')
                ORDER BY CASE WHEN column_name IN ('metadata_json','metadata') THEN 0 ELSE 1 END
                LIMIT 1
                """
                ),
                {"schema": schema, "table": data_table},
            ).scalar()
        if not col:
            return
        metadata_col = col

        with engine.begin() as conn:
            conn.execute(
                text(
                    f'UPDATE "{schema}"."{data_table}" '
                    f"SET context_id = (\"{metadata_col}\"->>'context_id')::uuid "
                    f"WHERE context_id IS NULL AND (\"{metadata_col}\"->>'context_id') = :cid"
                ),
                {"cid": context_id},
            )


# Module-level singleton
rag_service = LlamaIndexRAGService()
