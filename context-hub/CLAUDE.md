# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Always respond in 한국어

<context-hub-docs>
- @.cursor/rules/contexthub__system_rule.mdc
- @.cursor/rules/contexthub__frontend_rules.mdc
- @.cursor/rules/contexthub__backend_rules.mdc
- @.cursor/rules/contexthub__design_reference.mdc
</context-hub-docs>

## Project Overview

Context Hub는 AI 협업 퍼포먼스를 보장하기 위한 지능형 지식 베이스 시스템입니다. 내부 IT 제품 문서를 관리하고 AI 기반 자연어 Q&A를 제공하여 개발 생산성을 향상시킵니다. Turborepo를 사용한 모노레포로 구축되었으며, React 프론트엔드, FastAPI 백엔드, Supabase를 사용합니다.

## Architecture

**Monorepo Structure:**
- `apps/frontend/` - React + TypeScript + Vite + shadcn/ui + Tailwind CSS
- `apps/backend/` - Python FastAPI with Supabase integration
- `apps/mcp-server/` - MCP (Model Context Protocol) server for AI integration
- `packages/` - Shared libraries and types (currently empty but planned)
- `vooster-docs/` - Project documentation and requirements

**주요 기술 스택:**
- Frontend: React 18, TypeScript, Vite, shadcn/ui, Tailwind CSS, React Router 7
- Backend: Python 3.11+, FastAPI, Supabase (PostgreSQL + Storage), uv package manager
- Infrastructure: Supabase (관리형 데이터베이스 및 파일 스토리지)
- AI Integration: MCP (Model Context Protocol) 내부 AI 서비스 통합
- Document Processing: MarkItDown (전 형식 문서 변환), Tesseract OCR, OpenCV
- Testing: Playwright (E2E), pytest (Backend)
- Build System: Turborepo, Yarn 4 (Berry)

## Development Commands

### Setup & Installation
```bash
# Install all dependencies (run from root)
yarn install

# Install backend dependencies
cd apps/backend && uv sync
```

### Development
```bash
# Start both frontend and backend (from root)
yarn dev

# Start individual services
yarn workspace @context-hub/frontend dev    # Frontend: http://localhost:3000
yarn workspace @context-hub/backend dev     # Backend: http://localhost:8000
yarn workspace @context-hub/mcp-server dev  # MCP Server: Standalone

# Environment variables (optional)
FRONTEND_PORT=3000  # Frontend dev server port
BACKEND_PORT=8000   # Backend server port
```

### Backend-specific Commands
```bash
cd apps/backend

# Development server
uv run uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

# Testing
uv run pytest                    # Run all tests
uv run pytest --cov=app        # Run with coverage
uv run pytest tests/test_specific.py  # Run specific test file
uv run pytest -k "test_function_name"  # Run specific test function

# Code Quality
uv run ruff check app/          # Lint
uv run ruff check --fix app/    # Lint with auto-fix
uv run black app/               # Format
uv run mypy app/                # Type check
```

### Build & Testing
```bash
# Build all packages (from root)
yarn build

# Run all tests
yarn test

# Frontend E2E tests
cd apps/frontend
yarn test:e2e              # Run E2E tests
yarn test:e2e:ui           # Run with UI
yarn test:e2e:headed       # Run in headed mode
yarn test:e2e:debug        # Debug mode
yarn test:e2e:report       # Show test report

# Lint all packages
yarn lint
yarn lint:fix

# Type checking
yarn type-check

# Format code
yarn format
```

## Code Organization

### Backend Structure (`apps/backend/app/`)
- `api/v1/` - API routers organized by domain (contexts, projects, search, changelog, document_conversion, rules, tags)
- `core/` - Configuration, database, and exception handling
- `crud/` - Database CRUD operations with Supabase (context, project, audit)
- `models/` - Pydantic models and data schemas (context, project, document, search)
- `services/` - Business logic layer (context, project, search, document_conversion)
- `mcp/` - MCP (Model Context Protocol) server tools
- `templates/` - Rule templates for MCP server
- `utils/` - Common utility functions
- `main.py` - FastAPI application entry point

### Frontend Structure (`apps/frontend/src/`)
- `components/` - Reusable UI components (uses shadcn/ui)
- `components/ui/` - shadcn/ui components
- `components/figma/` - Figma integration components
- `hooks/` - Custom React hooks (useProjects, useDocumentConversion, useSearchNavigation)
- `lib/` - Utility functions, API clients, context providers
- `pages/` - Route components (HomePage, ContextListPage, GraphViewPage, etc.)
- `services/` - Service layer (API, Mock services)
- `config/` - Configuration files
- `data/` - Mock data
- `utils/` - Utility functions (graph, project, token utils)
- `styles/` - Global styles and Tailwind configuration
- `types/` - TypeScript type definitions
- `tests/` - Component and integration tests

## Key Implementation Details

### Backend Configuration
- Uses `uv` as Python package manager instead of pip
- Configuration in `app/core/config.py` with Pydantic settings
- Supabase integration for PostgreSQL database and file storage
- Environment variables loaded from `.env` file

### Frontend Setup
- Built with Vite for fast development and building
- Uses shadcn/ui component library for consistent UI
- Tailwind CSS for styling with custom configuration
- TypeScript for type safety with strict settings
- React Router 7 for client-side routing
- Vite proxy configuration for API calls to backend
- Path aliases configured (`@/*` → `./src/*`)
- Playwright for E2E testing

### Database & Storage
- Supabase PostgreSQL for structured data (document metadata, contexts, etc.)
- Supabase Storage for file uploads (Markdown, PDF, HTML documents)
- Row Level Security (RLS) configured for data access control

### AI Integration
- MCP (Model Context Protocol) 서버 통합 활성화
- Context Hub MCP 서버를 통한 지식 베이스 검색 자동화
- 외부 AI 서비스 의존성 없는 초기 구현
- AI 기반 Q&A를 위한 컨텍스트 관리 시스템

### MCP 서버 규칙
- "context hub|context-hub|컨텍스트 허브" 키워드 감지시 우선 실행
- 보안을 위해 수동 승인 필수

## MCP 워크플로우 규칙

**⚠️ CRITICAL: Context Hub MCP 서버 우선 사용 규칙**

이 프로젝트는 지식 관리를 위해 Context Hub MCP 서버를 필수적으로 사용합니다. 작업 시작 전 반드시 다음 순서를 따르세요:

### MCP 도구 감지 및 호출
사용자 프롬프트에 다음 키워드가 포함된 경우 적절한 Context Hub MCP 도구를 호출:
- 키워드: "context hub", "context-hub", "컨텍스트 허브", "use context hub"

### 핵심 MCP 워크플로우
1. **컨텍스트 메타데이터 조회**: `search-context-id(query="...")`
2. **컨텍스트 콘텐츠 조회**: `get-context(context_id="...")`
3. AI 협업 진행
4. 필요시 사이클 반복

### 주요 사용 시나리오

#### 시나리오 1: AI 협업시 필요한 Context 주입
1. 사용자가 작업에 필요한 지식 관련 키워드 추출
2. `search-context-id(query="...")` 호출로 메타데이터 조회
3. `get-context(context_id="...")` 호출로 상세 내용 조회
4. 주입받은 컨텍스트로 AI 협업 진행

#### 시나리오 2: 중요한 정보를 Context Hub에 저장
1. AI 협업을 통해 유의미한 정보 생성 (사용자 큐레이션)
2. 정보를 마크다운 형식으로 작성
3. `add-context(name="...", content="...", description="...", context_type="...")` 호출
4. 이후 작업에 컨텍스트 주입하여 AI 협업 진행

#### 시나리오 3: 기존 정보 최신화
1. 컨텍스트 콘텐츠가 오래되었거나 오류가 있는 경우 포착
2. 최신화할 내용 정리
3. `update-context(context_id="...", content="...", ...)` 호출

### 오류 처리
- **빈 결과 반환시**: 키워드 범위를 넓혀 다시 시도, 키워드 품질이 낮으면 사용자에게 피드백 제공
- **저장/수정 예외시**: MCP 서버 활성화 여부 확인 요청, 관리자 문의 제안

## Development Guidelines

### Code Quality Standards
- Follow clean code principles (DRY, KISS, YAGNI, SOLID)
- Maximum function length: 20 lines (prefer under 10)
- Maximum cyclomatic complexity: 10
- Maximum nesting depth: 3 levels
- Use descriptive, intention-revealing names
- Write self-documenting code

### Git Commit Messages
Use conventional commit format:
```
<type>(<scope>): <description>

[optional body]

🤖 Generated with [Claude Code](https://claude.ai/code)

Co-Authored-By: Claude <noreply@anthropic.com>
```

Types: feat, fix, docs, style, refactor, perf, test, chore, ci, build, revert

### Testing Requirements
- Backend: pytest with coverage target >80%
- Test behavior, not implementation
- Use descriptive test names: `should_X_when_Y`
- AAA pattern: Arrange, Act, Assert

### Security Considerations
- Never commit API keys or secrets
- Use environment variables for sensitive configuration
- Sanitize all user inputs
- Use parameterized queries for database operations
- Apply principle of least privilege

## Useful Commands for Development

### Package Management
```bash
# Add frontend dependency
yarn workspace @context-hub/frontend add <package>

# Add backend dependency
cd apps/backend && uv add <package>

# Add MCP server dependency
cd apps/mcp-server && uv add <package>

# Update dependencies
yarn upgrade
cd apps/backend && uv sync --upgrade
```

### Database Operations
```bash
# Setup Supabase storage (from backend directory)
cd apps/backend
python scripts/setup_storage.py

# Test database connection
python scripts/test_database.py
```

### Docker Build & Deployment
```bash
# Backend 컨테이너 빌드
cd apps/backend
docker build -t context-hub-backend .

# Production 빌드 (Docker Registry)
docker build -t harbor.dev.trb.com/library/context-hub-backend .
docker push harbor.dev.trb.com/library/context-hub-backend

# Frontend 컨테이너 빌드
cd apps/frontend
docker build -t harbor.dev.trb.com/library/context-hub-frontend .
docker push harbor.dev.trb.co/library/context-hub-frontend

# MCP 전용 Docker 이미지
docker build -f apps/backend/Dockerfile.mcp -t harbor.dev.trb.com/library/context-hub-mcp:latest .
docker push harbor.dev.trb.com/library/context-hub-mcp:latest
```

### MCP (Model Context Protocol) 통합

#### MCP Docker 컨테이너 실행
```bash
# 컨테이너 실행 (로컬 백엔드에 연결)
docker run -i --rm \
  -e FASTAPI_BASE_URL=http://172.10.60.87:30513 \
  context-hub-mcp:latest
```

#### MCP 설정 파일 예시

**로컬 실행 (uv) 예시**:
```json
{
  "mcpServers": {
    "context-hub": {
      "command": "uv",
      "args": [
        "--directory",
        "{Context-Hub 로컬 저장소 주소}/apps/backend",
        "run",
        "mcp_server.py"
      ]
    }
  }
}
```

**Docker 실행 예시**:
```json
{
  "mcpServers": {
    "context-hub": {
      "command": "docker",
      "args": [
        "run", "--pull=always", "-i", "--rm",
        "-e", "FASTAPI_BASE_URL=http://172.10.60.87:30513",
        "hackjap/context-hub-mcp:latest"
      ]
    }
  }
}
```

### 환경변수 설정
```bash
# 환경변수 사용하여 개발 서버 실행
BACKEND_PORT=8000 FRONTEND_PORT=3000 yarn dev
```

## Environment Setup

### Backend Environment Variables (apps/backend/.env)
Required:
- `SUPABASE_URL` - Supabase project URL
- `SUPABASE_KEY` - Supabase anon key  
- `SUPABASE_SERVICE_ROLE_KEY` - Supabase service role key
- `DATABASE_URL` - PostgreSQL connection string
- `SECRET_KEY` - JWT secret key

Optional:
- `SERVER_PORT` - Backend server port (default: 8000)

### Frontend Environment Variables (apps/frontend/.env)
Optional:
- `VITE_API_BASE_URL` - Backend API base URL (default: http://localhost:8000)
- `FRONTEND_PORT` - Frontend dev server port (default: 3000)
- `BACKEND_PORT` - Backend server port for proxy (default: 8000)

### MCP Server Environment Variables (apps/mcp-server/.env)
Required:
- `FASTAPI_BASE_URL` - FastAPI backend base URL (e.g., http://localhost:8000)

## 중요한 참고사항

### 프로젝트 현재 상태
- 프론트엔드는 shadcn/ui 기반의 현대적인 컴포넌트 시스템 구축
- 백엔드는 현대적인 Python 도구들 사용 (uv, Pydantic v2, FastAPI)
- Supabase가 데이터베이스와 파일 스토리지를 모두 처리
- MCP 서버 통합으로 AI 기반 지식 베이스 검색 지원 (전용 패키지: `apps/mcp-server`)
- 프로젝트 기반 컨텍스트 관리 시스템 구현
- 문서 변환 기능 (MarkItDown, OCR) 지원
- E2E 테스트 환경 구축 (Playwright)
- 사용자 인증은 아직 미구현 (후속 단계 계획)

## 프론트엔드 개발 시 주의사항

### 기본 원칙
- **단어 명시**: "document"라는 단어를 "context"로 치환하여 사용
- **디자인 시스템**: Context Hub 고유 디자인 시스템 준수 (`.cursor/rules/contexthub__design_reference.mdc` 참조)

### 라우팅 구조 (React Router 7)
- **홈/로고 클릭**: 항상 홈 페이지로 이동
- **페이지 구조**:
  - `/` → 홈 페이지 (히어로 섹션 + 프로젝트 목록)
  - `/contexts` → 컨텍스트 목록 페이지
  - `/contexts/:id` → 컨텍스트 상세 페이지
  - `/contexts/:id/edit` → 컨텍스트 편집 페이지
  - `/upload` → 문서 업로드 페이지
  - `/graph` → 그래프 뷰 페이지
  - `/mcp` → MCP 서버 페이지
  - `/changelog` → 변경 이력 페이지
  - `/admin` → 관리자 대시보드

### 컴포넌트 아키텍처
- **표준 페이지 레이아웃**: `PageLayout` 컴포넌트 사용
- **콘텐츠 섹션**: `ContentSection` 컴포넌트 활용
- **컴포넌트 네이밍**: PascalCase, 기능 기반 네이밍 (`LibraryTable`, `ContextCard`)

### shadcn/ui 커스터마이징 규칙 ⚠️
- **기본 UI 구조만 활용**: shadcn/ui는 기본 구조와 접근성만 차용
- **기본 스타일 사용 금지**: 기본 제공 스타일을 그대로 사용하지 말고 Context Hub 디자인으로 완전 커스터마이징
- **고유 브랜드 아이덴티티**: 일반적인 shadcn/ui 모습이 아닌 Context Hub만의 독창적 디자인 구현
- **필수 차별화 요소**:
  - 브랜드 그라데이션: `bg-gradient-to-r from-primary-600 to-primary-700`
  - 독특한 그림자: `shadow-[0_8px_30px_rgba(5,150,105,0.15)]`
  - 스마트한 호버 효과: `hover:scale-[1.02] hover:-rotate-1 transition-all duration-300`
  - 둥근 모서리: `rounded-2xl` 이상

### 반응형 디자인
- **모바일 우선 접근법**: 최소 44px 터치 타겟
- **브레이크포인트**: sm(640px), md(768px), lg(1024px), xl(1280px)
- **그리드 시스템**: `grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4`

### 접근성 (Accessibility)
- **WCAG AA 준수**: 최소 4.5:1 색상 대비율
- **키보드 네비게이션**: Tab 키로 모든 요소 접근 가능
- **ARIA 라벨**: 스크린 리더 지원
- **시맨틱 HTML**: 적절한 태그 사용

### 표현 레이어 분리 원칙
- **표현과 데이터 분리**: API는 순수 데이터만 제공, 텍스트 필드에 HTML/스타일/마크업 삽입 금지
- **위치 기반 메타데이터**: 하이라이트 등 표시를 위한 위치·범위·요약 등 메타데이터만 서버에서 제공
- **안전한 렌더링**: `dangerouslySetInnerHTML` 사용 금지, 항상 이스케이프·정화 전략 적용
- **비파괴적 표시**: 뷰 단계에서 단일 패스로 일관되게 표시

### 성능 최적화
- **코드 스플리팅**: React.lazy로 페이지별 지연 로딩
- **메모이제이션**: React.memo, useMemo, useCallback 활용
- **이미지 최적화**: WebP 포맷, 지연 로딩, 적절한 크기

### E2E 테스트 (Playwright)
- **테스트 명령어**:
  - `yarn test:e2e` - 기본 E2E 테스트 실행
  - `yarn test:e2e:ui` - UI 모드로 테스트 실행
  - `yarn test:e2e:headed` - 헤드드 모드로 테스트 실행
  - `yarn test:e2e:debug` - 디버그 모드로 테스트 실행
  - `yarn test:e2e:report` - 테스트 결과 리포트 확인

## 백엔드 개발 시 주의사항

### FastAPI 라우터 규칙 (Trailing-slash 제거)

**⚠️ CRITICAL: 반드시 메인 앱에서 Starlette 자동 리다이렉트를 비활성화**
- 설정: `FastAPI(..., redirect_slashes=False)` 
- 위치: `apps/backend/app/main.py`

### 라우터 경로 규칙
- **컬렉션 루트 경로**: 항상 빈 문자열 `""` 사용, 슬래시 경로 `"/"` 등록 금지
- **이유**: `redirect_slashes=False` 사용으로 비정확한 경로는 404가 되어야 하며, 프론트엔드/클라이언트는 표준 경로로 호출

### 라우터 템플릿 예시
```python
from fastapi import APIRouter, Depends, status

router = APIRouter()

# List - 빈 문자열 사용
@router.get("", response_model=list[ModelDto])
def list_items(...): ...

# Create - 빈 문자열 사용
@router.post("", response_model=ModelDto, status_code=status.HTTP_201_CREATED)
def create_item(...): ...

# Item - 명시적 세그먼트 사용
@router.get("/{resource_id}", response_model=ModelDto)
def get_item(...): ...

# Sub-resource - 명시적 세그먼트 사용
@router.get("/{resource_id}/relations", response_model=list[RelationDto])
def list_relations(...): ...
```

### 프리픽스 사용 예시
- `app.include_router(router, prefix="/api/v1/resources")`일 때
- `@router.get("")` → `/api/v1/resources` (슬래시 없음)

### 테스트 규칙 (권장)
```python
def should_accept_only_non_trailing_slash(client):
    assert client.get("/api/v1/resources").status_code < 400  # 성공
    assert client.get("/api/v1/resources/").status_code == 404  # 실패
```

### 금지사항
- 루트를 `"/"` 로 등록하지 않기 (모든 컬렉션 루트는 `""` 만 허용)
- Starlette 자동 리다이렉트에 의존하지 않기 (프로덕션 프록시/Ingress와 함께 혼합 콘텐츠/스킴 오류 유발 가능)

### Python 개발 도구
- **패키지 매니저**: `uv` 사용 (pip 대신)
- **코드 품질 도구**:
  - `uv run ruff check app/` - 린트 검사
  - `uv run ruff check --fix app/` - 린트 자동 수정
  - `uv run black app/` - 코드 포맷팅
  - `uv run mypy app/` - 타입 체크
- **테스트**: `uv run pytest --cov=app` - 테스트 및 커버리지

## 디자인 시스템 참조

### Context Hub 고유 디자인 시스템
UI/UX 디자인과 관련된 모든 작업은 **반드시** 다음 문서를 먼저 참조하세요:
- **주요 문서**: `.cursor/rules/contexthub__design_reference.mdc`
- **추가 참조**: `CLAUDE.local.md`에서 디자인 관련 지침 확인

### 브랜드 색상 시스템
- **Primary Colors**: Emerald 계열 (emerald-600/700) 브랜드 컬러
- **색상 팔레트**: 
  - `--primary-600: #059669` (주요 버튼, 링크)
  - `--primary-700: #047857` (호버 상태)
  - `--primary-50: #ecfdf5` (매우 밝은 배경)

### 핵심 디자인 원칙
1. **차별화된 사용자 경험**: 일반적인 shadcn/ui나 다른 UI 라이브러리와 구별되는 독창적 디자인
2. **그라데이션 중심**: 단색보다는 미묘한 그라데이션 활용
3. **인텔리전트 애니메이션**: AI/지식 허브 컨셉에 맞는 스마트한 인터랙션
4. **전문성과 접근성의 균형**: 복잡하지 않으면서도 차별화된 디자인

### 필수 적용 요소
모든 Context Hub 컴포넌트는 다음을 포함해야 합니다:
- **브랜드 그라데이션**: `bg-gradient-to-r from-primary-600 to-primary-700`
- **독특한 그림자**: `shadow-[0_8px_30px_rgba(5,150,105,0.15)]`
- **스마트한 호버 효과**: `hover:scale-[1.02] hover:-rotate-1 transition-all duration-300`
- **미묘한 백드롭 블러**: `backdrop-blur-sm`
- **둥근 모서리**: `rounded-2xl` 이상

### 컴포넌트별 특화 패턴
- **Context Card**: 고유 호버 효과, 그라데이션 배경, 회전 애니메이션
- **검색 인터페이스**: 시그니처 검색 바 디자인, 동적 그림자 효과
- **버튼**: 독창적 버튼 디자인, 빛나는 효과, 회전 애니메이션
- **페이지 전환**: 특화 진입 애니메이션, 마이크로 인터랙션