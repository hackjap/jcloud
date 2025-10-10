# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 필수 TDD 워크플로우

이 프로젝트는 TDD(테스트 주도 개발) 원칙을 따릅니다. 새로운 기능 구현이나 기존 코드 리팩터링 시 다음 사이클을 반드시 준수하세요:

1. **테스트 작성**: 요구사항을 반영한 실패하는 테스트 추가
2. **실패 확인**: `uv run pytest`로 새 테스트가 실제로 실패하는지 확인
3. **구현/수정**: 테스트를 통과하는 최소한의 로직 작성
4. **테스트 통과**: 모든 테스트가 성공할 때까지 구현 개선
5. **리팩터링**: 테스트 통과 상태에서 코드 품질 개선

## 개발 명령어

### 환경 설정
```bash
# 의존성 설치
uv sync

# 환경 변수 설정 (.env 파일 생성)
cp env.example .env
```

### 개발 서버 실행
```bash
# 표준 개발 서버
uv run uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

# 디버그 모드
uv run uvicorn app.main:app --reload --log-level debug
```

### 테스트 실행
```bash
# 전체 테스트 실행
uv run pytest

# 커버리지 포함 테스트
uv run pytest --cov=app

# 특정 테스트 파일
uv run pytest tests/unit/test_context_service.py

# 특정 테스트 함수
uv run pytest -k "test_create_context"

# 통합 테스트만 실행
uv run pytest tests/integration/

# 단위 테스트만 실행
uv run pytest tests/unit/
```

### 코드 품질 도구
```bash
# 린트 검사
uv run ruff check app/

# 린트 자동 수정
uv run ruff check --fix app/

# 코드 포맷팅
uv run black app/

# 타입 체크
uv run mypy app/

# 모든 품질 검사 실행
uv run ruff check app/ && uv run black app/ && uv run mypy app/
```

## 아키텍처 개요

### 핵심 설계 원칙
- **레이어드 아키텍처**: API → Service → CRUD → Database 레이어 분리
- **의존성 주입**: FastAPI의 Depends를 통한 의존성 관리
- **비동기 처리**: 모든 I/O 작업은 async/await 패턴 사용
- **타입 안정성**: Pydantic 모델을 통한 엄격한 타입 검증
- **테스트 격리**: 단위 테스트와 통합 테스트 분리

### 디렉토리 구조
```
app/
├── api/v1/                 # API 라우터 (도메인별)
│   ├── contexts/          # 컨텍스트 관리 API
│   ├── projects/          # 프로젝트 관리 API
│   ├── search/            # 검색 API
│   ├── workspaces/        # 워크스페이스 API
│   └── document_conversion/ # 문서 변환 API
├── core/                  # 핵심 설정
│   ├── config.py         # 환경 설정
│   ├── database.py       # DB 연결 관리
│   └── exceptions.py     # 커스텀 예외
├── crud/                  # 데이터베이스 CRUD 작업
├── models/               # Pydantic 모델
├── services/             # 비즈니스 로직
│   ├── ai_processor/     # AI 처리 서비스
│   └── rag/             # RAG 검색 서비스
├── mcp/                  # MCP 서버 도구
└── utils/                # 공통 유틸리티
```

### 데이터베이스 아키텍처
- **Primary DB**: Supabase PostgreSQL (메타데이터, 관계형 데이터)
- **Storage**: Supabase Storage (파일 업로드)
- **Vector DB**: PostgreSQL + pgvector (임베딩 저장)
- **Connection Pool**: SQLAlchemy 엔진 (pool_size=14, max_overflow=8)

### AI 통합 아키텍처
- **멀티 프로바이더 지원**: OpenAI, Anthropic Claude
- **문서 처리**: MarkItDown + OCR (Tesseract)
- **임베딩 오케스트레이션**: 비동기 임베딩 생성 및 상태 관리
- **RAG 검색**: LlamaIndex 기반 의미론적 검색

## 중요한 구현 패턴

### FastAPI 라우터 규칙
```python
# ⚠️ CRITICAL: 컬렉션 루트는 빈 문자열 사용
@router.get("", response_model=list[ModelDto])
def list_items(): ...

@router.post("", response_model=ModelDto)
def create_item(): ...

# 리소스별 경로는 명시적 세그먼트
@router.get("/{resource_id}", response_model=ModelDto)
def get_item(): ...
```

메인 앱에서 `redirect_slashes=False` 설정으로 정확한 경로만 허용.

### 서비스 레이어 패턴
```python
# 서비스는 순수 비즈니스 로직에 집중
class ContextService:
    def __init__(self, context_crud: ContextCRUD):
        self.context_crud = context_crud
    
    async def create_context(self, context_data: ContextCreate) -> Context:
        # 비즈니스 로직 구현
        pass
```

### 의존성 주입 패턴
```python
# CRUD와 서비스 의존성 주입
def get_context_service(
    db: Session = Depends(get_db)
) -> ContextService:
    return ContextService(ContextCRUD(db))

@router.post("")
def create_context(
    context_service: ContextService = Depends(get_context_service)
):
    # 컨트롤러 로직
    pass
```

### 예외 처리 패턴
```python
# 커스텀 예외 사용
raise ContextHubException(
    status_code=404,
    message="Context not found",
    details={"context_id": context_id}
)
```

## 테스트 구조

### 테스트 조직
- `tests/unit/`: 단위 테스트 (모킹 사용)
- `tests/integration/`: 통합 테스트 (실제 DB 연결)
- `tests/conftest.py`: 공통 fixture 정의

### 테스트 명명 규칙
```python
def test_should_create_context_when_valid_data_provided():
    # Given
    context_data = ContextCreate(name="Test", content="Content")
    
    # When
    result = context_service.create_context(context_data)
    
    # Then
    assert result.name == "Test"
```

### 중요한 테스트 패턴
- **AAA 패턴**: Arrange, Act, Assert
- **모킹**: `unittest.mock` 사용하여 외부 의존성 격리
- **픽스처**: pytest fixture로 테스트 데이터 관리
- **비동기 테스트**: `pytest-asyncio` 사용

## MCP (Model Context Protocol) 통합

### MCP 서버 아키텍처
- **독립형 MCP 서버**: `apps/mcp-server/` (별도 패키지)
- **도구 정의**: `app/mcp/tools.py` (검색, 조회 도구)
- **API 엔드포인트**: `/mcp/get-context` (외부 통합용)

### MCP 도구 패턴
```python
async def handle_search_context_hub(
    query: str | None = None,
    context_id: str | None = None
) -> dict:
    # MCP 도구 로직 구현
    pass
```

## 문서 처리 아키텍처

### 지원 형식
- **Text**: Markdown, TXT, CSV
- **Office**: DOCX, XLSX, PPTX
- **Images**: PNG, JPG (OCR 처리)
- **Web**: HTML

### 변환 파이프라인
1. **파일 업로드**: Supabase Storage
2. **형식 감지**: MIME type 기반
3. **변환 처리**: MarkItDown + OCR
4. **후처리**: 마크다운 정리 및 검증
5. **임베딩**: 비동기 벡터 생성

## 환경 설정

### 필수 환경 변수
```env
# Supabase 설정
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# 데이터베이스
DATABASE_URL=postgresql://user:pass@host:5432/db

# 보안
SECRET_KEY=your-secret-key
```

### AI 기능 설정 (선택사항)
```env
# AI 프로바이더 설정
AI_FEATURES_ENABLED=true
AI_PROVIDER=openai  # 또는 anthropic
OPENAI_API_KEY=your-key
ANTHROPIC_API_KEY=your-key
```

## 성능 고려사항

### 데이터베이스 최적화
- **연결 풀링**: SQLAlchemy pool_size=14 설정
- **쿼리 최적화**: N+1 문제 방지를 위한 eager loading
- **인덱싱**: 검색 성능을 위한 적절한 DB 인덱스

### 비동기 처리
- **임베딩 생성**: 백그라운드 작업으로 처리
- **파일 변환**: 큰 파일의 비동기 처리
- **AI API 호출**: timeout 및 rate limiting 적용

### 캐싱 전략
- **AI 응답**: 반복 요청 최적화
- **검색 결과**: 자주 조회되는 컨텍스트 캐싱

## Docker 빌드

### 개발용 이미지
```bash
docker build -t context-hub-backend .
```

### 프로덕션 이미지
```bash
docker build -t harbor.dev.trb.com/library/context-hub-backend .
docker push harbor.dev.trb.com/library/context-hub-backend
```

### MCP 전용 이미지
```bash
docker build -f Dockerfile.mcp -t harbor.dev.trb.com/library/context-hub-mcp:latest .
```

## 새 기능 추가 가이드

### 1. API 엔드포인트 추가
```bash
# 1. 라우터 생성
mkdir app/api/v1/new_feature
touch app/api/v1/new_feature/__init__.py
touch app/api/v1/new_feature/router.py

# 2. 모델 정의
touch app/models/new_feature.py

# 3. CRUD 작업
touch app/crud/new_feature.py

# 4. 서비스 로직
touch app/services/new_feature_service.py

# 5. 테스트 작성
touch tests/unit/test_new_feature.py
touch tests/integration/test_new_feature_api.py
```

### 2. 라우터 등록
```python
# app/main.py에 추가
from app.api.v1.new_feature.router import router as new_feature_router
app.include_router(new_feature_router, prefix="/api/v1/new-feature", tags=["new-feature"])
```

### 3. 데이터베이스 변경
- Supabase SQL Editor에서 스키마 변경
- 해당 변경사항을 `sql/` 디렉토리에 기록
- 마이그레이션 스크립트 작성 시 `scripts/` 디렉토리 활용

## 문제 해결

### 일반적인 오류
- **환경 변수 누락**: `.env` 파일 확인
- **데이터베이스 연결 실패**: Supabase 설정 검증
- **테스트 실패**: 의존성 격리 확인
- **임포트 오류**: Python path 설정 확인

### 디버깅 도구
```bash
# 로그 레벨 조정
uv run uvicorn app.main:app --log-level debug

# 데이터베이스 연결 테스트
python scripts/test_database.py

# Storage 설정 확인
python scripts/setup_storage.py
```

### 성능 프로파일링
- **SQL 쿼리**: SQLAlchemy echo=True 설정
- **API 응답시간**: FastAPI middleware 활용
- **메모리 사용량**: 큰 파일 처리 시 모니터링