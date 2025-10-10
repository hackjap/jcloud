# 컨텍스트 엔지니어링(통합 안내)

!!! note "통합 안내"
본 문서의 내용은 '컨텍스트란?' 페이지로 통합되었습니다. 최신 내용은 [컨텍스트란?](./index.md)에서 확인하세요.

# 문서 구조

효과적인 문서 구조 설계를 통해 사용자가 필요한 정보를 빠르게 찾을 수 있도록 하는 방법을 설명합니다.

## 왜 Context-Hub가 필요한가? (문제 정의)

AI를 실무에 도입하려는 많은 조직과 개인은 "AI를 잘 써서 개발 효율을 올리고 싶다"는 공통된 목표를 가지고 있습니다. 하지만 막상 AI 개발 도구(Cursor, Claude Code, ChatGPT, Gemini 등)를 사용하다 보면, 기대만큼의 효율을 얻기 어렵다는 현실적인 문제에 직면하게 됩니다. 이는 AI에게 '컨텍스트'를 효과적으로 제공하지 못하기 때문에 발생하는 다양한 문제점들 때문이며, Context-Hub는 이러한 문제들을 해결하기 위해 탄생했습니다.

### 1. 프롬프트 한계 (Prompt Limitations)

AI와 대화하며 작업을 진행할 때, 우리는 '~~~ 해줘'와 같은 프롬프트를 입력합니다. 이때 AI가 최적의 결과물을 도출하기 위해서는 단순히 짧은 지시문이 아닌, 작업의 조건, 배경, 요구사항 등 상세한 정보가 필요합니다. 하지만 매번 이 모든 정보를 프롬프트에 일일이 입력하는 것은 시간과 노력이 많이 드는 비효율적인 작업입니다.

**조직 및 도메인 특화 지식 반영의 어려움**: 일반적인 AI 모델은 인터넷에 공개된 방대한 데이터를 학습했지만, 특정 조직의 고유한 개발 규칙, 내부 정책, 도메인 전문 용어와 같은 특화된 지식은 알지 못합니다. 이러한 정보가 프롬프트에 제대로 반영되지 않으면, AI는 품질이 낮은 코드나 일반적인 답변을 생성하게 됩니다.

**완벽한 프롬프트 작성의 어려움**: 좋은 프롬프트를 작성하는 것은 중요하지만, 상황마다 최적의 프롬프트를 작성하는 것은 매우 어렵고 복잡한 작업입니다. 'MASTER_PROMPT.md'와 같이 잘 정의된 프롬프트 템플릿을 준비하더라도, 실제 업무의 유동적인 상황에 완벽하게 대응하기는 힘듭니다. 이는 곧 '프롬프팅 비용(시간과 돈)'으로 이어집니다.

### 2. 정보 불일치 (Information Discrepancy)

조직의 지식과 정보는 끊임없이 변화하고 업데이트됩니다. 만약 AI가 최신화되지 않은 이전 버전(Legacy) 문서를 참조하게 된다면 어떤 문제가 발생할까요?

**품질 저하 및 재작업 빈번**: AI가 구식 정보를 기반으로 작업을 수행하면, 현재 시스템의 요구사항과 맞지 않는 결과물이 나올 가능성이 높습니다. 이는 결국 개발된 코드나 작성된 문서의 품질을 저하시키고, 불필요한 재작업을 발생시켜 효율성을 떨어뜨립니다. Context-Hub 없이는 AI가 항상 최신 정보를 참조하고 있는지 확인하기 어렵습니다.

### 3. 정보 탐색 비용 (Information Search Cost)

대부분의 조직에서는 문서, 위키, 코드 저장소, 회의록 등 업무에 필요한 정보가 여러 곳에 분산되어 관리됩니다. AI가 특정 작업을 수행하기 위해 필요한 컨텍스트를 찾아 헤매는 것은 물론, 사람이 직접 정보를 탐색하고 취합하는 데에도 과도한 시간이 소요됩니다.

**비효율적인 업무 준비 및 분석**: AI에게 필요한 컨텍스트를 주입하기 위해 개발자가 여러 시스템을 오가며 정보를 수집해야 한다면, 이는 AI의 협업 이점을 상쇄시키는 요인이 됩니다. Context-Hub는 분산된 지식을 한곳에 모아 AI가 쉽게 접근하고 활용할 수 있도록 함으로써, 정보 탐색 비용을 획기적으로 줄여줍니다.

### 4. 컨텍스트 드리프트 (Context Drift)

프로젝트가 장기화되거나 여러 이해관계자가 참여하는 경우, AI에게 제공되는 컨텍스트는 시간이 지남에 따라 누락되거나 산발적으로 갱신될 수 있습니다.

**AI 추론의 불완전성**: AI가 최신 정보 대신 오래되거나 불완전한 정보를 기반으로 추론하게 되면, 일관성 없는 결과를 도출하거나 중요한 세부 사항을 놓칠 수 있습니다. 이는 특히 대화 기록이 길어지면서 이전 컨텍스트를 잊어버리는 '컨텍스트 드리프트' 현상으로 이어지기도 합니다. Context-Hub는 컨텍스트를 체계적으로 관리하고 지속적으로 업데이트함으로써, AI가 항상 완전하고 최신 정보를 기반으로 추론하도록 지원합니다.

### 결론: Context-Hub의 해결 방안

결론적으로, Context-Hub는 이러한 프롬프트의 한계, 정보 불일치, 정보 탐색 비용, 컨텍스트 드리프트와 같은 문제들을 해결하고, 컨텍스트 엔지니어링 기반으로 AI 협업을 지원하는 시스템을 개발함으로써 실무에서 AI를 200% 활용할 수 있도록 돕습니다.

---

## 컨텍스트 허브 아키텍처: 문서 + RAG로 컨텍스트를 제공하는 구조

### 개요

컨텍스트 허브는 두 가지 축으로 컨텍스트를 제공합니다.

- **문서 기반 컨텍스트**: `Context` 레코드에 저장된 `content`(문자열/JSON)와 메타데이터
- **RAG 기반 컨텍스트**: LlamaIndex + PGVector를 사용해 컨텍스트와 연결된 문서·텍스트를 임베딩하고, 의미 기반 검색으로 스니펫을 제공

### 데이터/서비스 구성요소 (코드 기준)

- 모델/스키마: `app/models/context.py` (`Context`, `ContextCreate`, `ContextList`)
- 컨텍스트 API: `app/api/v1/contexts/router.py`
  - 생성 `POST ""`, 목록 `GET ""`, 단건 `GET "/{id}"`, 수정 `PUT "/{id}"`, 삭제 `DELETE "/{id}"`
  - 임베딩 트리거/상태: `POST "/{id}/embed"`, `GET "/{id}/embedding-status"`, `DELETE "/{id}/embeddings"`
- 검색 API: `app/api/v1/search/router.py`
  - 퍼지 검색: `POST/GET ""`
  - 벡터 검색: `POST/GET "/vector"`, 집계 출력: `POST "/vector/aggregated"`
- 서비스 레이어
  - `context_service.py`: 단건 조회 최적화(감사 로깅 포함)
  - `search_service.py`: DB 퍼지 검색, 가중치/하이라이트/워크스페이스 조인
  - `rag/llamaindex_service.py`: LlamaIndex + PGVector 임베딩/검색, 메타데이터 필터
  - `embedding_orchestrator.py`: 임베딩 상태 관리 및 백그라운드 오케스트레이션

### 흐름도 (고수준)

```mermaid
flowchart TD
  A[Context Create] -->|content, metadata| B[(Postgres: contexts)]
  A -->|POST /contexts/{id}/embed| C[Embedding Orchestrator]
  C -->|read context| B
  C -->|embed content + md files| D[PGVector: data_llamaindex_embeddings]
  E[User Search] -->|POST/GET /search| F[Search Service]
  F -->|DB fuzzy| B
  E -->|POST/GET /search/vector| G[RAG Service]
  G -->|semantic search| D
  G -->|aggregate/format| H[API Response]
  F -->|score/highlight| H
```

### 임베딩 파이프라인 핵심

1. 사용자가 컨텍스트 생성 후, 필요 시 `POST /api/v1/contexts/{id}/embed`로 임베딩을 트리거
2. `embedding_orchestrator`가 상태를 `processing`으로 전환 후 `rag_service.reembed_context` 호출
3. `rag_service`는
   - `metadata.rag.markdown_paths` 또는 `metadata.markdown_paths`를 해석하여 실제 .md 파일 로딩
   - `context.content`에서 텍스트를 추출하여 Document로 추가
   - 워크스페이스/프로젝트 메타데이터를 부여하고 PGVector에 저장 및 인덱스 구성
4. 완료 시 컨텍스트의 `embedding_status=success`로 갱신, 실패 시 `failed`와 오류 메시지 기록

### 검색 전략

- 퍼지 검색(DB)
  - 대상: `name`, `description`, `content`, `metadata.tags`
  - 특징: 키워드/동의어 확장, 하이라이트, 워크스페이스 조인 필터
  - 엔드포인트: `POST/GET /api/v1/search`

- 벡터 검색(RAG)
  - 대상: 임베딩된 스니펫(문서/컨텐츠 기반)
  - 필터: `workspace`(필수), `project`(선택), `context_type`, `tags`, `date_range`
  - 엔드포인트: `POST/GET /api/v1/search/vector`, 집계 출력 `POST /api/v1/search/vector/aggregated`

### 메타데이터와 필터링

- 임베딩 문서에는 다음 메타데이터가 부여됩니다: `context_id`, `context_name`, `workspace`, `project`, `source`
- `workspace`는 필수, `project`가 없으면 "none"으로 강제 설정하여 필터 안정성 확보
- 리스트 API에서는 `tags=a,b`(콤마)·`version`·`team` 등으로 필터 가능

### 운영 팁

- 컨텐츠는 가능한 구조화(JSON)하여 섹션·출처를 보존하면 검색 품질이 향상됩니다.
- 워크스페이스/프로젝트 매핑을 유지하면 RAG 필터 정확도가 높아집니다.
- 임베딩 실패는 `embedding_status/embedding_error`로 추적하고 필요 시 수동 재처리하세요.
