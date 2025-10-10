# MANDATORY Rules
- Always respond in 한국어

# Repository Guidelines

## Project Structure & Module Organization
- `apps/frontend` (React + TypeScript, Vite): 소스 `src/`, E2E `tests/e2e/`, 빌드 산출물 `dist/`.
- `apps/backend` (FastAPI): 앱 코드 `app/`, 테스트 `tests/`, 유틸 스크립트 `scripts/`.
- `apps/mcp-server`: MCP 서버 엔트리 `mcp_server.py`.
- `packages/types`: 공유 TS 타입, 빌드 산출물 `dist/`.
- `docs`: 제품/아키텍처 문서. 루트 `turbo.json`은 Turborepo 설정.

## 컨텍스트 허브 핵심 패키징 트리
```text
context-hub/
├── apps/
│   ├── backend/
│   │   ├── app/
│   │   ├── tests/
│   │   └── scripts/
│   ├── frontend/
│   │   ├── src/
│   │   ├── tests/
│   │   └── dist/
│   └── mcp-server/
│       ├── mcp_server.py
│       ├── rules/
│       └── test/
├── packages/
│   └── types/
│       ├── src/
│       └── dist/
└── docs/
```

## Build, Test, and Development Commands
- 루트 설치/개발: `yarn install`, `BACKEND_PORT=8000 FRONTEND_PORT=3000 yarn dev`.
- 루트 빌드/검증: `yarn build`, `yarn test`, `yarn lint`, `yarn type-check`, `yarn clean`.
- 프런트엔드: `yarn workspace @context-hub/frontend dev|build|lint|type-check`.
  - E2E: `yarn workspace @context-hub/frontend test:e2e` (UI: `test:e2e:ui`).
- 백엔드: `cd apps/backend && uv sync` 후
  - 실행: `uv run uvicorn app.main:app --reload --port 8000` 또는 `yarn workspace @context-hub/backend dev`.
  - 테스트: `uv run pytest` (커버리지: `uv run pytest --cov=app`).

## Coding Style & Naming Conventions
- JS/TS: Prettier(2칸, single quotes, width 80, 세미콜론 사용). ESLint: `prefer-const`, `no-var`, `no-unused-vars`.
- React: 컴포넌트 PascalCase; 모듈/파일 kebab-case. 공용 타입은 `packages/types`.
- Python: Black(line length 88), Ruff(`E,F,I,N, W, UP`), Mypy 사용. 함수 `snake_case`, 클래스 `PascalCase`.
- Pre-commit: Husky + lint-staged로 FE/BE 포매팅/린트 자동화.

## Testing & TDD Guidelines
- 프런트엔드: Playwright 스펙은 `apps/frontend/tests/e2e/*.spec.ts`에 위치하며, 실행 시 개발 서버가 자동 기동되고 결과는 `apps/frontend/test-results/`에 저장됩니다. 변경 시 필요한 시나리오를 추가하고 `yarn workspace @context-hub/frontend test:e2e`로 검증하세요.
- 백엔드: Pytest는 `apps/backend/tests/test_*.py`를 탐지합니다. 신규 비즈니스 로직이나 복잡한 리팩터링에는 다음 TDD 사이클을 따릅니다: 1) 요구 동작을 드러내는 실패 테스트를 추가하고 `uv run pytest <target>`으로 실패를 확인한다; 2) `apps/backend/app/`에서 최소 구현으로 테스트를 통과시킨다; 3) 동일 명령으로 재검증하며 필요 시 리팩터링을 병행한다; 4) `uv run pytest`로 전체 회귀를 점검하고 테스트 그린 상태를 유지한다; 5) 테스트와 구현 변경을 하나의 커밋으로 묶어 흐름을 기록한다.
- 전 서비스 공통: 변경사항은 관련 단위/통합 테스트를 추가·갱신하고 로컬에서 전부 통과한 뒤 PR을 올립니다.

## Commit & Pull Request Guidelines
- 커밋 컨벤션: `feat:`, `fix:`, `refactor:`, `remove:`, `hotfix:` 등. 예) `feat(frontend): add graph zoom controls`.
- PR: 명확한 설명, 관련 이슈 링크, UI 변경 시 스크린샷/GIF, 테스트 커버리지 메모 포함. CI 통과 및 필요한 문서 갱신.

## Security & Configuration Tips
- 비밀값 커밋 금지. 백엔드 `.env`, 프런트엔드 `apps/frontend/env.template` 참고.
- 로컬 예시: `BACKEND_PORT=8000 FRONTEND_PORT=3000 yarn dev`.

## Agent-Specific Notes
- 이 파일의 범위는 리포지토리 전역. 스타일 가이드를 준수하고, 변경은 최소/국소적으로 수행.
- 문제의 근본원인을 고치되, 무관한 코드 리팩터/수정은 피함. 테스트/문서를 함께 갱신.
