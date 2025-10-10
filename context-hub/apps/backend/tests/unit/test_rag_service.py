"""LlamaIndex RAG 서비스에 대한 단위 테스트."""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from types import SimpleNamespace
from uuid import uuid4

import pytest

from app.services.rag.llamaindex_service import LlamaIndexRAGService


def test_resolve_markdown_paths_files_and_dir(tmp_path: Path):
    # Create markdown files
    f1 = tmp_path / "a.md"
    f1.write_text("# A\n")
    f2 = tmp_path / "b.markdown"
    f2.write_text("# B\n")
    sub = tmp_path / "sub"
    sub.mkdir()
    f3 = sub / "c.md"
    f3.write_text("# C\n")
    # Non-md file
    (tmp_path / "ignore.txt").write_text("x")

    svc = LlamaIndexRAGService()
    paths = svc.resolve_markdown_paths([str(f1), str(tmp_path)])

    # All markdown files should be discovered, unique, absolute
    assert str(f1.resolve()) in paths
    assert str(f2.resolve()) in paths
    assert str(f3.resolve()) in paths
    assert not any(p.endswith("ignore.txt") for p in paths)


def test_resolve_markdown_paths_skips_invalid():
    svc = LlamaIndexRAGService()
    paths = svc.resolve_markdown_paths(["/this/does/not/exist.md", "~/definitely_not_here.md"])
    assert paths == []


@pytest.mark.asyncio
async def test_embed_for_context_inserts_docs(monkeypatch: pytest.MonkeyPatch):
    """컨텍스트 임베딩이 마크다운과 본문 Doc을 인덱스에 삽입하는지 검증."""
    service = LlamaIndexRAGService()

    # 강제로 준비 완료 상태로 전환
    monkeypatch.setattr('app.services.rag.llamaindex_service.LLAMA_OK', True)
    monkeypatch.setattr(service, 'ready', lambda: True)

    # 마크다운 로더를 스텁으로 교체
    markdown_doc = SimpleNamespace(metadata={}, text='markdown file')
    def fake_loader(paths, meta):
        markdown_doc.metadata.update({k: v for k, v in meta.items() if v is not None})
        return [markdown_doc]
    monkeypatch.setattr(service, '_load_markdown_documents', fake_loader)

    # 연결 및 벡터 스토어 초기화 우회
    def fake_ensure_connected():
        service._vector_store = object()
    monkeypatch.setattr(service, '_ensure_connected', fake_ensure_connected)

    @dataclass
    class StubDocument:
        text: str
        metadata: dict

    monkeypatch.setattr('app.services.rag.llamaindex_service.Document', lambda text: StubDocument(text=text, metadata={}))
    monkeypatch.setattr('app.services.rag.llamaindex_service.StorageContext', SimpleNamespace(from_defaults=lambda vector_store: object()))

    class FakeIndex:
        def __init__(self):
            self.insert_calls = []
            self.created_docs = []

        def insert(self, doc):
            self.insert_calls.append(doc)

    fake_index = FakeIndex()

    class FakeVectorStoreIndex:
        @staticmethod
        def from_documents(docs, storage_context=None):
            fake_index.created_docs = docs
            return fake_index

        @staticmethod
        def from_vector_store(vector_store, storage_context=None):
            return fake_index

    monkeypatch.setattr('app.services.rag.llamaindex_service.VectorStoreIndex', FakeVectorStoreIndex)

    context_id = uuid4()
    context = {
        'id': context_id,
        'name': 'Sample Context',
        'content': {'text': 'inline content'},
        'metadata': {
            'rag': {
                'markdown_paths': ['ignored.md'],
                'workspace': 'workspace-123',
                'project': 'project-456',
            }
        }
    }

    await service.embed_for_context(context=context)

    # 새 인덱스가 생성되며 문서가 2개(마크다운 + 본문) 포함되는지 확인
    assert isinstance(service._index, FakeIndex)
    assert len(fake_index.created_docs) == 2
    doc_from_content = [doc for doc in fake_index.created_docs if doc.text == 'inline content'][0]
    assert doc_from_content.metadata['workspace'] == 'workspace-123'
    assert doc_from_content.metadata['project'] == 'project-456'
    assert markdown_doc.metadata['workspace'] == 'workspace-123'
    assert markdown_doc.metadata['project'] == 'project-456'


@pytest.mark.asyncio
async def test_search_with_filters_uses_workspace_filter(monkeypatch: pytest.MonkeyPatch):
    """워크스페이스 필터가 적용된 LlamaIndex 검색 경로를 검증."""
    service = LlamaIndexRAGService()
    monkeypatch.setattr('app.services.rag.llamaindex_service.LLAMA_OK', True)
    monkeypatch.setattr(service, 'ready', lambda: True)
    monkeypatch.setattr(service, '_ensure_connected', lambda: None)

    class DummyQueryEngine:
        def __init__(self, response):
            self._response = response
            self.last_query = None

        def query(self, enhanced_query):
            self.last_query = enhanced_query
            return self._response

    class DummyIndex:
        def __init__(self, response):
            self._response = response
            self.last_filters = None
            self.engine = DummyQueryEngine(response)

        def as_query_engine(self, **kwargs):
            self.last_filters = kwargs.get('filters')
            return self.engine

    response = SimpleNamespace(source_nodes=[
        SimpleNamespace(text='Snippet', metadata={'context_id': 'ctx-1', 'context_name': 'Ctx', 'workspace': 'workspace-abc', 'project': 'project-xyz'}, score=0.9)
    ])
    dummy_index = DummyIndex(response)
    service._index = dummy_index

    expected_filters = object()
    monkeypatch.setattr(service, '_build_metadata_filters', lambda **kwargs: expected_filters)

    results = await service.search_with_filters(
        query='API',
        workspace='workspace-abc',
        project='project-xyz',
        limit=1,
    )

    assert len(results) == 1
    assert results[0]['context_uuid'] == 'ctx-1'
    assert dummy_index.last_filters is expected_filters
    assert 'workspace-abc' in dummy_index.engine.last_query


@pytest.mark.asyncio
async def test_search_with_filters_excludes_other_workspace(monkeypatch: pytest.MonkeyPatch):
    """다른 워크스페이스 컨텍스트는 검색 결과에서 제외된다."""
    service = LlamaIndexRAGService()
    monkeypatch.setattr('app.services.rag.llamaindex_service.LLAMA_OK', True)
    monkeypatch.setattr(service, 'ready', lambda: True)
    monkeypatch.setattr(service, '_ensure_connected', lambda: None)

    class DummyFilters:
        def __init__(self, workspace):
            self.workspace = workspace

    other_node = SimpleNamespace(text='Other', metadata={'context_id': 'ctx-2', 'context_name': 'Other', 'workspace': 'workspace-other'}, score=0.8)
    matching_node = SimpleNamespace(text='Match', metadata={'context_id': 'ctx-1', 'context_name': 'Match', 'workspace': 'workspace-abc'}, score=0.9)

    class DummyQueryEngine:
        def __init__(self, nodes, filters):
            self.nodes = nodes
            self.filters = filters
            self.last_query = None

        def query(self, enhanced_query):
            self.last_query = enhanced_query
            workspace = getattr(self.filters, 'workspace', None)
            filtered = [n for n in self.nodes if n.metadata.get('workspace') == workspace]
            return SimpleNamespace(source_nodes=filtered)

    class DummyIndex:
        def __init__(self, nodes):
            self.nodes = nodes
            self.last_filters = None
            self.engine = None

        def as_query_engine(self, **kwargs):
            self.last_filters = kwargs.get('filters')
            self.engine = DummyQueryEngine(self.nodes, self.last_filters)
            return self.engine

    dummy_index = DummyIndex([matching_node, other_node])
    service._index = dummy_index

    def build_filters(workspace, **kwargs):
        return DummyFilters(workspace)

    monkeypatch.setattr(service, '_build_metadata_filters', build_filters)

    results = await service.search_with_filters(
        query='검색',
        workspace='workspace-abc',
        limit=5,
    )

    assert len(results) == 1
    assert results[0]['context_uuid'] == 'ctx-1'
    assert dummy_index.last_filters.workspace == 'workspace-abc'
    assert 'workspace-abc' in dummy_index.engine.last_query
