# Context Hub: AI 협업을 위한 컨텍스트 관리 시스템

**AI 협업 퍼포먼스를 극대화하는 컨텍스트 엔지니어링 플랫폼**입니다. 조직의 지식, 규칙, 패턴, 가이드라인을 체계적으로 구조화하고, MCP (Model Context Protocol)를 통해 Cursor, Claude Code, Gemini CLI 등의 AI 클라이언트에 작업별 맞춤 컨텍스트를 지능적으로 주입하여 정확하고 일관된 AI 협업을 지원합니다.

## 🏗️ 프로젝트 구조

```
context-hub/
├── apps/
│   ├── frontend/          # React + TypeScript + Vite + shadcn/ui
│   ├── backend/           # Python FastAPI + Supabase
│   └── mcp-server/        # MCP (Model Context Protocol) 서버
├── packages/              # 공유 라이브러리
└── vooster-docs/          # 프로젝트 문서
```

## 🚀 주요 기능

### **🤖 AI 에이전트 연동**
- MCP를 지원하는 AI 에이전트에서 자연어로 Context Hub를 검색하고 문서를 조회할 수 있습니다.

### **🔍 지능형 검색**
- **2단계 워크플로우**: 키워드 검색 → 상세 조회
- **자연어 처리**: 한국어 자연어 검색 지원
- **관련도 평가**: 0.0-1.0 스케일 정량적 관련성 측정
- **하이라이트 표시**: 매칭된 키워드 부분 강조

### **📋 문서 관리**
- **다양한 문서 형식**: Markdown, PDF, HTML 지원
- **버전 관리**: 컨텍스트별 변경 이력 추적
- **메타데이터 관리**: 풍부한 문서 속성 정보
- **내부 지식 특화**: 기업 내부 문서 관리 최적화

## 📚 개발 기술 스택

### **Frontend**
- React 18, TypeScript, Vite
- shadcn/ui (UI 컴포넌트 시스템)
- Tailwind CSS, React Router 7
- Playwright (E2E 테스트)
- Node.js 18+, Yarn 4 (Berry)

### **Backend**
- Python 3.11+, FastAPI
- Supabase (PostgreSQL + Storage)
- uv (Python 패키지 매니저)
- pytest (백엔드 테스트, 커버리지 >80%)

### **AI Integration**
- MCP (Model Context Protocol)
- MarkItDown (전 형식 문서 변환)
- Tesseract OCR, OpenCV
- LlamaIndex (RAG 검색)
- OpenAI, Anthropic Claude API 지원

## 📖 문서

### **사용 가이드**
- **[Context Hub 가이드라인](docs/context-hub-guidelines.md)** - AI 클라이언트를 위한 종합 사용 가이드
- **[효과적인 자연어 질문 패턴](docs/context-hub-guidelines.md#💡-효과적인-자연어-질문-가이드)** - AI 응답 품질 향상을 위한 질문 가이드

### **기술 문서**
- **[MCP(Model Context Protocol) 아키텍처](docs/mcp.md)** - Context7 기반 MCP 아키텍처 설계도 및 구현 가이드
- **[MCP 서버 설정](apps/backend/docs/mcp-server-status.md)** - MCP 서버 구성 및 상태 관리
- **[MCP 자동 호출 규칙](.cursor/rules/contexthub__system_rule.mdc)** - IDE/에이전트의 자동 호출 규칙 예시

## 📁 패키지별 상세 정보

### Frontend (`apps/frontend`)

- **기술 스택**: React 18, TypeScript, Vite, shadcn/ui, Tailwind CSS, React Router 7
- **포트**: 3000 (기본값, FRONTEND_PORT 환경변수로 변경 가능)
- **빌드 결과**: `dist/`
- **테스트**: Playwright E2E 테스트 지원

### Backend (`apps/backend`)

- **기술 스택**: FastAPI, Python 3.11+, Supabase, uv, pytest
- **포트**: 8000 (기본값, BACKEND_PORT 환경변수로 변경 가능)
- **API 문서**: http://localhost:8000/docs
- **테스트**: 단위 테스트 및 통합 테스트, 커버리지 >80% 목표

### Shared Libraries (`packages/`)

- **현재 상태**: 계획 중 (향후 공유 TypeScript 타입, 유틸리티 등 추가 예정)
- **용도**: 프론트엔드-백엔드 간 공유 라이브러리

## 🚀 로컬 환경 설정

- 개발 서버 실행: \*최상위 경로에서 실행

```bash
# backend, frontend 동시 실행
yarn dev

# 또는 개별 실행
yarn workspace @context-hub/frontend dev  # http://localhost:3000
yarn workspace @context-hub/backend dev   # http://localhost:8000/
```

### 의존성 설치

1. 의존성 설치: \*최상위 경로에서 실행

```bash
# frontend 의존성 설치
yarn install

# backend 의존성 설치
cd apps/backend && uv sync
```

2. 접속 정보:

- frontend: http://localhost:3000
- backend: http://localhost:8000/

## 🧪 테스트

```bash
# 전체 테스트 (모든 패키지)
yarn test

# 백엔드 테스트
cd apps/backend
uv run pytest                    # 기본 테스트 실행
uv run pytest --cov=app        # 커버리지 포함
uv run pytest tests/unit/      # 단위 테스트만
uv run pytest tests/integration/ # 통합 테스트만

# 프론트엔드 E2E 테스트
cd apps/frontend
yarn test:e2e              # E2E 테스트 실행
yarn test:e2e:ui           # UI 모드로 테스트
yarn test:e2e:headed       # 헤드드 모드로 테스트
yarn test:e2e:debug        # 디버그 모드로 테스트
yarn test:e2e:report       # 테스트 결과 리포트 확인

# 린팅 및 타입 체크
yarn lint                  # 전체 프로젝트 린트
yarn lint:fix              # 린트 자동 수정
yarn type-check            # 타입 체크
yarn format                # 코드 포맷팅
```

## 📦 배포

```bash
# 프로덕션 빌드
yarn build

# 백엔드 컨테이너 빌드 (Docker)
cd apps/backend && docker build -t context-hub-backend .
```

### Docker 빌드 및 배포

```bash
# 백엔드 컨테이너 빌드
cd apps/backend
docker build -t harbor.dev.trb.com/library/context-hub-backend .
docker push harbor.dev.trb.com/library/context-hub-backend

# 프론트엔드 컨테이너 빌드
cd apps/frontend
docker build -t harbor.dev.trb.com/library/context-hub-frontend .
docker push harbor.dev.trb.com/library/context-hub-frontend

# MCP 전용 Docker 이미지 빌드
docker build -f apps/backend/Dockerfile.mcp -t harbor.dev.trb.com/library/context-hub-mcp:latest .
docker push harbor.dev.trb.com/library/context-hub-mcp:latest

# 환경변수를 사용한 개발
BACKEND_PORT=8000 FRONTEND_PORT=3000 yarn dev
```

## 🤖 MCP (Model Context Protocol) 사용 가이드

Context Hub은 MCP를 통해 AI 에이전트(Cursor, Claude Desktop 등)와 연동할 수 있습니다.

### MCP 전용 Docker 이미지 빌드/실행

```bash
# 이미지 빌드
docker build -f apps/backend/Dockerfile.mcp -t harbor.dev.trb.com/library/context-hub-mcp:latest .

# (옵션) 레지스트리 태그/푸시
docker push harbor.dev.trb.com/library/context-hub-mcp:latest

# 컨테이너 실행 (로컬 백엔드에 연결)
docker run -i --rm \
  -e FASTAPI_BASE_URL=http://172.10.60.87:30513 \
  harbor.dev.trb.com/library/context-hub-mcp:latest
```

- **FASTAPI_BASE_URL**: 베이스 호스트만 지정합니다. `/api/v1`는 포함하면 안 됩니다. `mcp_server.py`가 내부에서 경로를 조합합니다.
- macOS/Windows Docker Desktop에서는 로컬 호스트 접근 시 `host.docker.internal`을 사용하세요. (Linux는 필요 시 `--network host` 또는 적절한 브릿지 네트워크 사용)

### MCP 설정 파일 예시

- 에이전트/클라이언트별 설정 파일 위치와 명칭은 다를 수 있습니다(예: `.mcp.json`, `.cursor/mcp.json`). 아래 예시를 참고해 자신의 도구에 맞게 적용하세요.

#### 로컬 실행(uv) 예시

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

#### Docker 실행 예시

```json
{
  "mcpServers": {
    "context-hub": {
      "command": "docker",
      "args": [
        "run",
        "--pull=always",
        "-i",
        "--rm",
        "-e",
        "FASTAPI_BASE_URL=http://172.10.60.87:30513",
        "hackjap/context-hub-mcp:latest"
      ]
    }
  }
}
```

### AI 에이전트 사용법

1. **백엔드 서버 실행**

```bash
# 최상위에서 서버, 클라이언트 모두 실행
yarn dev
# 백엔드 서버만 단독 실행
cd apps/backend && uv run uvicorn app.main:app --reload --port 8000
```

2. **AI 에이전트에서 자연어 요청**

```
👤 프롬프트 입력:
"트럼본 API 인증 구현 방법이 궁금해"

🤖 AI 에이전트가 자동으로:
1. Context Hub MCP 호출
2. 관련 문서 검색 결과 분석
3. 상세 내용 조회
4. 코드/가이드와 함께 답변 제공
```

#### **효과적인 질문 패턴**
```
✅ 좋은 예시:
"트럼본에서 React 컴포넌트를 만들 때 네이밍 규칙은?"
"API 호출 시 인증 토큰을 어떻게 처리해?"
"배포할 때 환경변수 설정 방법을 알려줘"

❌ 피해야 할 예시:
"개발 어떻게 해?"
"시스템이 뭐야?"
"line 157의 함수명이 뭐야?"
```

### MCP 환경변수

- **FASTAPI_BASE_URL**: FastAPI 백엔드의 베이스 URL (예: `http://localhost:8000`). `/api/v1`는 포함하지 않습니다.
- (옵션) `.env` 파일: `apps/backend` 경로의 `.env`를 자동 로드하려고 시도합니다. 컨테이너 이미지에는 기본적으로 포함되지 않으므로 필요 시 `-v` 마운트로 주입하세요.

### MCP 워크플로우

Context Hub MCP 서버는 다음과 같은 워크플로우로 작동합니다:

1. **검색 단계**: `search-context` 도구로 관련 컨텍스트 메타데이터 조회
2. **상세 조회**: `get-context` 도구로 특정 컨텍스트의 전체 내용 조회
3. **관리 기능**: `add-context`, `update-context` 도구로 컨텍스트 생성 및 수정

AI 에이전트는 "context hub", "context-hub", "컨텍스트 허브" 등의 키워드를 감지하면 자동으로 Context Hub MCP 서버를 호출하여 관련 지식을 검색하고 활용합니다.

## 🛠️ 개발 가이드

### 코드 품질 기준
- **테스트 주도 개발 (TDD)**: 새 기능 구현 시 테스트 먼저 작성
- **코드 커버리지**: 백엔드 >80% 목표
- **타입 안정성**: TypeScript strict 모드, Python mypy 사용
- **린팅**: ESLint, Ruff를 통한 코드 품질 관리

### Git 커밋 메시지 규칙
```
<type>(<scope>): <description>

[optional body]

🤖 Generated with [Claude Code](https://claude.ai/code)

Co-Authored-By: Claude <noreply@anthropic.com>
```

타입: feat, fix, docs, style, refactor, perf, test, chore, ci, build, revert

### 패키지 의존성 관리
```bash
# 프론트엔드 의존성 추가
yarn workspace @context-hub/frontend add <package>

# 백엔드 의존성 추가
cd apps/backend && uv add <package>

# 의존성 업데이트
yarn upgrade
cd apps/backend && uv sync --upgrade
```

## 🤝 기여하기

1. 이슈 확인 또는 생성
2. Feature 브랜치 생성: `git checkout -b feature/T-XXX-description`
3. TDD 원칙에 따라 테스트 먼저 작성
4. 기능 구현 및 모든 테스트 통과 확인
5. 코드 품질 검사 통과: `yarn lint && yarn type-check`
6. 변경사항 커밋: `git commit -m 'feat(scope): description'`
7. 브랜치 푸시: `git push origin feature/T-XXX-description`
8. Pull Request 생성

## 🔧 환경 설정

### 필수 환경 변수

**Backend (apps/backend/.env)**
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

**Frontend (apps/frontend/.env) - 선택사항**
```env
VITE_API_BASE_URL=http://localhost:8000
FRONTEND_PORT=3000
BACKEND_PORT=8000
```

**MCP Server 환경 변수**
```env
FASTAPI_BASE_URL=http://localhost:8000
```

### AI 기능 설정 (선택사항)
```env
AI_FEATURES_ENABLED=true
AI_PROVIDER=openai  # 또는 anthropic
OPENAI_API_KEY=your-key
ANTHROPIC_API_KEY=your-key
```

## 📄 라이선스

이 프로젝트는 사내 사용을 위한 프로젝트입니다.
