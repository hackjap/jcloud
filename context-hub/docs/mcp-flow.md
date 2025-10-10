# Context Hub MCP 서버 흐름도

Context Hub 프로젝트의 MCP (Model Context Protocol) 서버 흐름을 나타내는 시퀀스 다이어그램입니다.

```mermaid
sequenceDiagram
    participant Client as MCP Client
    participant MCP as MCP Tool Handler
    participant API as FastAPI Backend
    participant DB as Supabase PostgreSQL
    participant Storage as Supabase Storage
    participant Audit as Audit System

    %% MCP Tool Registration & Setup
    Note over Client, MCP: MCP Tool Registration
    Client->>MCP: Register get-context tool
    MCP->>MCP: Load environment config
    Note over MCP: FASTAPI_BASE_URL=http://localhost:8000

    %% User Query Processing
    Note over Client, API: Query Processing Flow
    Client->>MCP: get-context(context_id)
    MCP->>MCP: Start response timer
    
    %% API Call Routing
    alt Specific Context ID Query
        MCP->>API: GET /api/v1/contexts/{context_id}
        API->>DB: Query specific context
        DB-->>API: Context data or null
        API-->>MCP: Single context response
        Note over MCP: contexts = [context] if exists else []
    else General Context Search
        MCP->>API: GET /api/v1/contexts/?params
        Note over API: Build query parameters:<br/>context_type, session_id, user_id, is_active
        API->>DB: Query with filters & pagination
        DB-->>API: Paginated context list
        API-->>MCP: ContextList response
        Note over MCP: Extract contexts & total count
    end

    %% Service Layer Processing
    Note over API, Audit: Backend Processing
    API->>API: Route to context service
    API->>Audit: Log access attempt
    API->>DB: Optimized query execution
    Note over API: Timeout: 1 second max response

    %% Response Formatting
    Note over MCP, Client: Response Processing
    MCP->>MCP: Calculate response_time_ms
    MCP->>MCP: Format MCP-compatible response
    Note over MCP: {contexts, total_count,<br/>response_time_ms, success}
    
    %% Error Handling
    alt Success Path
        MCP-->>Client: Successful response with contexts
    else Timeout Error
        Note over MCP: TimeoutException (>2s)
        MCP-->>Client: Error response with empty contexts
    else HTTP Error
        Note over MCP: HTTPStatusError
        MCP-->>Client: Error response with status code
    else General Error
        Note over MCP: Exception
        MCP-->>Client: Error response with error message
    end

    %% Audit Logging
    Note over API, Audit: Audit Trail
    API->>Audit: Log successful/failed access
    Note over Audit: Records: action, IP, user_agent,<br/>response_time, context_data
```

## 주요 구성 요소

### 1. MCP Tool Handler (`app/mcp/tools.py`)
- MCP 클라이언트(Claude Code CLI, Cursor, Claude Desktop 등)에서 호출되는 MCP 도구
- HTTP 클라이언트를 통해 FastAPI 엔드포인트 호출
- 2초 타임아웃 설정으로 신속한 응답 보장

### 2. FastAPI Backend (`app/api/v1/contexts/router.py`)
- RESTful API 엔드포인트 제공
- 1초 응답 시간 목표로 최적화
- 컨텍스트 필터링 및 페이지네이션 지원

### 3. Context Service (`app/services/context_service.py`)
- 최적화된 컨텍스트 조회 로직
- 감사 로깅 자동 처리
- 데이터베이스 성능 최적화

## 데이터 흐름

- **요청 흐름**: MCP Client → MCP Tool → API → Service → Database
- **응답 흐름**: Database → Service → API → MCP Tool → MCP Client
- **감사 흐름**: 모든 접근 시도가 자동으로 로깅됨

## 핵심 기능

### 컨텍스트 검색
- ID별 검색: 특정 컨텍스트 조회
- 타입별 필터링: document, session, user 타입
- 세션별 필터링: 특정 세션의 컨텍스트
- 사용자별 필터링: 특정 사용자의 컨텍스트

### 성능 최적화
- MCP 호출 타임아웃: 2초
- API 응답 목표: 1초 이내
- 비동기 처리로 동시성 향상

### 오류 처리
- **TimeoutException**: 2초 초과 시 타임아웃 처리
- **HTTPStatusError**: HTTP 상태 코드 오류 처리
- **General Exception**: 일반적인 예외 상황 처리

### 감사 추적
- 모든 API 호출 로깅
- 접근 시도 기록 (성공/실패)
- IP 주소, User-Agent 정보 수집
- 응답 시간 측정 및 기록

## 기술적 특징

### MCP 호환성
- Model Context Protocol 표준 준수
- 표준화된 응답 형식 제공
- 컨텍스트 메타데이터 관리

### 확장성
- 페이지네이션 지원 (limit: 100)
- 다양한 필터링 옵션
- 유연한 쿼리 파라미터 처리

### 보안성
- 모든 접근 시도 감사 로깅
- 환경 변수를 통한 설정 관리
- 타임아웃을 통한 리소스 보호

이 MCP 서버 흐름은 Context Hub의 핵심인 지식 베이스 컨텍스트를 효율적으로 관리하고, AI 모델이 필요한 문서 정보를 신속하게 조회할 수 있도록 설계되었습니다.