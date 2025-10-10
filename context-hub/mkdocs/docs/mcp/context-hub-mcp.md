# Context Hub MCP 서버 도구 기능 가이드

## 개요

AI 협업을 위한 지능형 컨텍스트 관리 시스템으로, MCP 프로토콜을 통해 다양한 AI 클라이언트와 연동하여 개발 생산성을 향상시킵니다.

## 도구 목록

### 1. get-context

!!! info "기능"
    단일 컨텍스트의 상세 정보 조회

**매개변수**:

- `context_id` (필수): 조회할 컨텍스트의 UUID

**사용 예시**:
```
사용자: "특정 컨텍스트의 상세 내용을 확인하고 싶어"
→ AI가 자동으로 get-context 도구 호출
```

### 2. search-context

!!! info "기능"
    벡터 검색을 통한 컨텍스트 검색

**매개변수**:

- `query` (필수): 검색할 내용/키워드
- `project` (선택): 특정 프로젝트로 검색 범위 제한
- `limit` (선택, 기본값: 5, 최대: 100): 최대 반환 결과 수
- `format_mode` (선택, 기본값: `item`): `item`은 개별 문서 목록, `aggregate`는 요약 응답 + 관련 문서 번호 제공
- `per_item_format` (선택): `format_mode`가 `item`일 때 하이라이트 포맷 적용 여부 (기본값 `true`)
- `max_snippets_per_context` (선택): `format_mode=aggregate`일 때 컨텍스트당 포함할 스니펫 최대 개수 (기본값 2)

**사용 예시**:
```
사용자: "backend-service 프로젝트의 API 문서 찾아줘"
→ AI가 자동으로 search-context 도구 호출 (프로젝트 필터 적용)

사용자: "React 훅 사용법에 대한 정보가 필요해"
→ AI가 query="React 훅 사용법"으로 search-context 도구 호출

사용자: "관련 내용을 요약으로 묶어서 보여줘"
→ AI가 format_mode="aggregate"로 search-context 도구 호출
```

### 3. now-workspace

!!! info "기능"
    현재 워크스페이스 정보 조회

**매개변수**:
- 매개변수 없음 (X-Workspace-ID 헤더에서 워크스페이스 자동 추출)

**사용 예시**:
```
사용자: "현재 워크스페이스 정보를 알려줘"
→ AI가 자동으로 now-workspace 도구 호출

사용자: "지금 작업 중인 워크스페이스는 어디야?"
→ AI가 now-workspace로 워크스페이스 상세 정보 조회
```

**주요 용도**:
- 워크스페이스 설정 확인
- 현재 작업 환경 컨텍스트 파악
- 프로젝트 소속 워크스페이스 확인

### 4. add-context

!!! info "기능"
    새로운 컨텍스트 생성 및 임베딩 워크플로우 실행

**매개변수**:

- `name` (필수): 생성할 컨텍스트의 이름
- `context_type` (필수): 컨텍스트 타입 (예: `document`, `session`, `user`)
- `content` (필수): 저장할 내용 (문자열 또는 JSON 객체)
- `description` (선택): 컨텍스트 설명
- `document_ids` (선택): 연결할 문서 ID 목록
- `session_id` / `user_id` (선택): 세션/사용자 기반 컨텍스트 정보
- `version` (선택): 컨텍스트 버전 (기본 `1.0.0`)
- `is_active` (선택): 활성화 여부
- `metadata` (선택): 추가 메타데이터 (JSON)
- `project` (선택): 컨텍스트와 연결할 프로젝트 이름 (UUID는 자동 매핑)

!!! note "워크스페이스/프로젝트 지정"
    `X-Workspace-ID` 헤더에서 워크스페이스를 자동으로 추출하며, `project`를 전달하면 MCP 서버가 FastAPI API를 통해 프로젝트 UUID를 조회하여 자동 매핑합니다.

**사용 예시**:
```
사용자: "새로운 API 가이드 문서를 Context Hub에 추가해줘"
→ AI가 add-context 도구를 호출해 컨텍스트 생성 후 임베딩 상태를 모니터링
```



## 반환 데이터 구조

=== "search-context"

    ```json
    {
      "success": true,
      "results": [
        {
          "context_uuid": "abc123-def456-ghi789",
          "context_name": "컨텍스트 이름",
          "snippet": "검색된 내용 미리보기...",
          "similarity_score": 0.95,
          "formatted": "하이라이트된 검색 결과"
        }
      ],
      "total_count": 10,
      "response_time_ms": 150,
      "answer": "검색 결과 요약",
      "related_documents": [
        {
          "index": 1,
          "title": "문서 제목",
          "context_id": "abc123-def456-ghi789",
          "url": "http://context-hub.dev.trb.com/context/abc123"
        }
      ],
      "selection_map": {
        "1": "abc123-def456-ghi789"
      },
      "ui_message": "검색 결과 요약\n\n관련 문서 (번호 입력으로 선택):\n문서 1) 문서 제목 · abc123\n\n선택 방법: 관련 문서의 번호만 입력하세요 (예: 1).",
      "metadata": {
        "workspace": "my-workspace",
        "project": "frontend-library",
        "search_type": "vector_search",
        "format_mode": "item",
        "recommended_context_id": "abc123-def456-ghi789"
      }
    }
    ```

=== "get-context"

    ```json
    {
      "contexts": [
        {
          "id": "abc123-def456-ghi789",
          "name": "컨텍스트 이름",
          "content": "마크다운 콘텐츠",
          "description": "설명",
          "context_type": "documentation",
          "project_id": "프로젝트 UUID",
          "created_at": "2024-01-01T00:00:00Z",
          "updated_at": "2024-01-01T00:00:00Z"
        }
      ],
      "total_count": 1,
      "success": true,
      "response_time_ms": 100
    }
    ```


=== "now-workspace"

    ```json
    {
      "success": true,
      "workspace": {
        "id": "12345678-1234-1234-1234-123456789abc",
        "name": "개발팀 워크스페이스",
        "description": "주요 개발 프로젝트를 위한 워크스페이스",
        "status": "active",
        "metadata": {
          "department": "engineering",
          "team_size": 12,
          "default_project": "frontend-web"
        },
        "is_deleted": false,
        "created_at": "2024-01-01T00:00:00Z",
        "updated_at": "2024-01-15T10:30:00Z"
      },
      "response_time_ms": 80
    }
    ```

=== "add-context"

    ```json
    {
      "success": true,
      "context": {
        "id": "ctx_12345678-1234-1234-1234-123456789abc",
        "name": "API 가이드",
        "context_type": "document",
        "workspace_id": "ws_123",
        "content": "# API 가이드\n새로운 문서 내용",
        "metadata": {
          "service": "backend"
        }
      },
      "context_id": "ctx_12345678-1234-1234-1234-123456789abc",
      "workspace_id": "ws_123",
      "project_id": "proj_456",
      "embedding_status": "processing",
      "embedding_error": null,
      "embedding_attempts": 1,
      "warnings": [
        "임베딩이 아직 처리 중입니다. 일정 시간 후 다시 확인하세요."
      ],
      "response_time_ms": 420
    }
    ```


## 오류 처리 및 문제 해결

### 일반적인 오류 상황과 해결 방법

!!! warning "검색 결과 없음"
    **증상**: "관련 컨텍스트를 찾을 수 없습니다"
    
    **원인**:
    - 키워드가 너무 구체적이거나 오타 포함
    - 해당 프로젝트에 관련 문서가 등록되지 않음
    - 워크스페이스 설정 오류
    
    **해결 방법**:
    1. 더 일반적인 키워드로 재검색
    2. 프로젝트 필터를 제거하고 전체 검색
    3. 워크스페이스 설정 확인

!!! error "MCP 서버 연결 실패"
    **증상**: 도구 호출이 응답하지 않거나 타임아웃
    
    **원인**:
    - Context Hub 백엔드 서버 다운
    - 네트워크 연결 문제
    - MCP 서버 설정 오류
    
    **해결 방법**:
    1. 백엔드 서버 상태 확인 (일반적으로 `http://localhost:8000/health`)
    2. MCP 서버 재시작
    3. 네트워크 연결 상태 확인

!!! warning "권한 오류"
    **증상**: "접근 권한이 없습니다" 또는 빈 결과 반환
    
    **원인**:
    - 워크스페이스별 권한 제한
    - 프로젝트 접근 권한 부족
    
    **해결 방법**:
    1. 워크스페이스 설정 확인
    2. 관리자에게 프로젝트 접근 권한 요청



## 성능 최적화

### 실제 응답 시간 (참고값)

| 작업 유형 | 일반적인 시간 | 영향 요인 |
|-----------|---------------|-----------|
| 검색 쿼리 | 100-500ms | 데이터베이스 크기, 네트워크 지연 |
| 컨텍스트 조회 | 50-200ms | 컨텍스트 크기, 캐시 상태 |

### 성능 향상 팁

!!! tip "효율적인 사용 방법"
    **검색 최적화**:
    - `limit` 값을 적절히 설정 (많은 결과가 필요하지 않다면 기본값 5개 사용)
    - 프로젝트 필터를 활용해 검색 범위 축소
    - 구체적인 키워드 사용으로 정확도 향상
    
    **캐싱 활용**:
    - 자주 사용하는 컨텍스트는 AI가 자동으로 캐시 활용
    - 동일한 검색어 반복 사용 시 빠른 응답 기대 가능
    
    **네트워크 최적화**:
    - 로컬 환경에서 백엔드 서버 실행 시 최적 성능
    - 원격 서버 사용 시 네트워크 지연 고려 필요


---
