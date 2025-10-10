# API 레퍼런스

Context Hub의 모든 REST API 엔드포인트와 데이터 모델을 상세히 설명합니다.

## 🔗 API 기본 정보

### Base URL
- **로컬 개발**: `http://localhost:8000`
- **프로덕션**: `https://your-domain.com`

### API 문서
- **Swagger UI**: `{BASE_URL}/docs`
- **ReDoc**: `{BASE_URL}/redoc`

### 응답 형식
모든 API는 JSON 형식으로 응답하며, 에러 발생 시 다음과 같은 구조를 따릅니다:

```json
{
  "detail": "Error message",
  "details": {} // 추가 에러 세부사항
}
```

## 📋 워크스페이스 API

### 워크스페이스 목록 조회
```http
GET /api/v1/workspaces
```

**응답**:
```json
{
  "workspaces": [
    {
      "id": "uuid",
      "name": "개발팀",
      "description": "개발팀 워크스페이스",
      "created_at": "2024-01-01T00:00:00Z",
      "updated_at": "2024-01-01T00:00:00Z"
    }
  ],
  "total_count": 1
}
```

### 워크스페이스 생성
```http
POST /api/v1/workspaces
```

**요청 본문**:
```json
{
  "name": "새 워크스페이스",
  "description": "워크스페이스 설명"
}
```

### 워크스페이스 수정
```http
PUT /api/v1/workspaces/{workspace_id}
```

### 워크스페이스 삭제
```http
DELETE /api/v1/workspaces/{workspace_id}
```

## 📁 프로젝트 API

### 프로젝트 목록 조회
```http
GET /api/v1/projects?workspace_id={workspace_id}
```

**응답**:
```json
{
  "projects": [
    {
      "id": "uuid",
      "name": "Context Hub",
      "description": "지능형 지식 베이스",
      "workspace_id": "uuid",
      "created_at": "2024-01-01T00:00:00Z",
      "updated_at": "2024-01-01T00:00:00Z"
    }
  ],
  "total_count": 1
}
```

### 프로젝트 생성
```http
POST /api/v1/projects
```

**요청 본문**:
```json
{
  "name": "새 프로젝트",
  "description": "프로젝트 설명",
  "workspace_id": "uuid"
}
```

### 프로젝트 수정
```http
PUT /api/v1/projects/{project_id}
```

### 프로젝트 삭제
```http
DELETE /api/v1/projects/{project_id}
```

## 📄 컨텍스트 API

### 컨텍스트 목록 조회
```http
GET /api/v1/contexts?project_id={project_id}&workspace={workspace}&limit={limit}&offset={offset}
```

**쿼리 매개변수**:
- `project_id` (선택): 특정 프로젝트 필터링
- `workspace` (선택): 워크스페이스 필터링
- `limit` (선택): 결과 개수 제한 (기본값: 20)
- `offset` (선택): 결과 시작 위치 (기본값: 0)

**응답**:
```json
{
  "contexts": [
    {
      "id": "uuid",
      "name": "API 가이드",
      "content": "# API 사용법\n...",
      "description": "API 사용 가이드",
      "context_type": "document",
      "tags": ["API", "개발"],
      "project_id": "uuid",
      "created_at": "2024-01-01T00:00:00Z",
      "updated_at": "2024-01-01T00:00:00Z",
      "version": 1
    }
  ],
  "total_count": 1
}
```

### 컨텍스트 생성
```http
POST /api/v1/contexts
```

**요청 본문**:
```json
{
  "name": "새 컨텍스트",
  "content": "마크다운 내용",
  "description": "컨텍스트 설명",
  "context_type": "document",
  "tags": ["태그1", "태그2"],
  "project_id": "uuid"
}
```

### 컨텍스트 조회
```http
GET /api/v1/contexts/{context_id}
```

### 컨텍스트 수정
```http
PUT /api/v1/contexts/{context_id}
```

### 컨텍스트 삭제
```http
DELETE /api/v1/contexts/{context_id}
```

## 🔍 검색 API

### 컨텍스트 검색
```http
POST /api/v1/search
```

**요청 본문**:
```json
{
  "query": "API 인증 방법",
  "project": "Context Hub",
  "workspace": "개발팀",
  "limit": 5,
  "context_type": "document",
  "tags": ["API"]
}
```

**응답**:
```json
{
  "results": [
    {
      "context_id": "uuid",
      "name": "API 인증 가이드",
      "description": "JWT 토큰을 사용한 API 인증 방법",
      "relevance_score": 0.95,
      "highlights": ["API", "인증"],
      "project_name": "Context Hub",
      "tags": ["API", "인증"],
      "context_type": "document"
    }
  ],
  "total_count": 1,
  "search_time_ms": 45
}
```

### 유사 컨텍스트 추천
```http
GET /api/v1/search/similar/{context_id}?limit={limit}
```

## 🏷️ 태그 API

### 태그 목록 조회
```http
GET /api/v1/tags?workspace={workspace}
```

**응답**:
```json
{
  "tags": [
    {
      "name": "API",
      "count": 15,
      "color": "#3B82F6"
    },
    {
      "name": "개발",
      "count": 23,
      "color": "#10B981"
    }
  ],
  "total_count": 2
}
```

### 태그 생성
```http
POST /api/v1/tags
```

**요청 본문**:
```json
{
  "name": "새태그",
  "color": "#F59E0B",
  "workspace": "개발팀"
}
```

## 📄 문서 변환 API

### 문서 변환 작업 시작
```http
POST /api/v1/document-conversion/convert
```

**요청 형식**: `multipart/form-data`

**필드**:
- `file`: 변환할 파일 (PDF, DOCX, PPTX, 이미지 등)
- `workspace`: 워크스페이스 이름
- `project_id`: 프로젝트 ID (선택)
- `use_ocr`: OCR 사용 여부 (boolean, 기본값: true)
- `language`: OCR 언어 설정 (기본값: "kor+eng")

**응답**:
```json
{
  "job_id": "uuid",
  "status": "processing",
  "message": "문서 변환을 시작했습니다"
}
```

### 변환 작업 상태 조회
```http
GET /api/v1/document-conversion/status/{job_id}
```

**응답**:
```json
{
  "job_id": "uuid",
  "status": "completed",
  "progress": 100,
  "result": {
    "converted_content": "# 문서 제목\n변환된 마크다운 내용...",
    "metadata": {
      "original_filename": "document.pdf",
      "pages": 5,
      "conversion_time": 12.3
    }
  }
}
```

### 변환 이력 조회
```http
GET /api/v1/document-conversion/history?workspace={workspace}&limit={limit}
```

## 📊 상태 및 통계 API

### 시스템 상태 확인
```http
GET /api/v1/status/health
```

**응답**:
```json
{
  "status": "healthy",
  "database": "connected",
  "storage": "available",
  "ocr": "ready",
  "timestamp": "2024-01-01T00:00:00Z"
}
```

### 워크스페이스 통계
```http
GET /api/v1/status/stats/{workspace_id}
```

**응답**:
```json
{
  "workspace_id": "uuid",
  "projects_count": 5,
  "contexts_count": 120,
  "total_size_mb": 45.2,
  "last_activity": "2024-01-01T00:00:00Z",
  "popular_tags": [
    {"name": "API", "count": 25},
    {"name": "개발", "count": 18}
  ]
}
```

## 🏗️ 변경 이력 API

### 변경 이력 조회
```http
GET /api/v1/changelog?workspace={workspace}&limit={limit}&offset={offset}
```

**응답**:
```json
{
  "changes": [
    {
      "id": "uuid",
      "action": "create",
      "resource_type": "context",
      "resource_id": "uuid",
      "resource_name": "API 가이드",
      "description": "새 컨텍스트 생성",
      "timestamp": "2024-01-01T00:00:00Z",
      "workspace": "개발팀"
    }
  ],
  "total_count": 1
}
```

## 🔐 인증 및 권한

현재 Context Hub는 개발 단계로 인증 시스템이 구현되지 않았습니다. 향후 JWT 기반 인증이 추가될 예정입니다.

### 계획된 인증 방식
```http
Authorization: Bearer {JWT_TOKEN}
```

## 📊 데이터 모델

### Context 모델
```typescript
interface Context {
  id: string;
  name: string;
  content: string;
  description?: string;
  context_type: 'document' | 'session' | 'template';
  tags: string[];
  project_id?: string;
  created_at: string;
  updated_at: string;
  version: number;
}
```

### Project 모델
```typescript
interface Project {
  id: string;
  name: string;
  description?: string;
  workspace_id: string;
  created_at: string;
  updated_at: string;
}
```

### Workspace 모델
```typescript
interface Workspace {
  id: string;
  name: string;
  description?: string;
  created_at: string;
  updated_at: string;
}
```

### SearchResult 모델
```typescript
interface SearchResult {
  context_id: string;
  name: string;
  description?: string;
  relevance_score: number;
  highlights: string[];
  project_name?: string;
  tags: string[];
  context_type: string;
}
```

## ⚠️ 에러 코드

| 상태 코드 | 설명 | 예시 |
|-----------|------|------|
| 400 | Bad Request | 잘못된 요청 형식 |
| 404 | Not Found | 리소스를 찾을 수 없음 |
| 422 | Validation Error | 입력 데이터 검증 실패 |
| 500 | Internal Server Error | 서버 내부 오류 |

### 일반적인 에러 응답
```json
{
  "detail": "Validation error",
  "details": {
    "field": "name",
    "message": "필드는 필수입니다"
  }
}
```

## 🚀 성능 및 제한사항

### API 제한사항
- 컨텍스트 내용 최대 크기: **10MB**
- 파일 업로드 최대 크기: **50MB**
- 검색 결과 최대 개수: **100개**
- 태그 최대 개수: **20개/컨텍스트**

### 성능 목표
- 검색 응답 시간: **< 200ms**
- 컨텍스트 조회: **< 100ms**
- 문서 변환: **< 30초** (10MB 문서 기준)

!!! tip "API 활용 팁"
    - 대량의 데이터 조회 시 `limit`과 `offset`을 활용한 페이지네이션을 권장합니다
    - 검색 성능 최적화를 위해 적절한 프로젝트 필터링을 사용하세요
    - OCR 작업은 시간이 오래 걸릴 수 있으므로 비동기 처리 패턴을 따르세요

!!! note "개발 중인 기능"
    - 사용자 인증 및 권한 관리
    - 실시간 알림 시스템
    - 고급 분석 및 인사이트 API