# Implementation Plan: 컨텍스트 ID 복사 버튼 추가

**Branch**: `001-context-id-uuid` | **Date**: 2025-09-15 | **Spec**: [spec.md](/Users/lango/vivecoding/inbox/context-hub/specs/001-context-id-uuid/spec.md)
**Input**: Feature specification from `/specs/001-context-id-uuid/spec.md`

## Execution Flow (/plan command scope)
```
1. Load feature spec from Input path
   → ✅ Feature spec loaded successfully
2. Fill Technical Context (scan for NEEDS CLARIFICATION)
   → ✅ Project Type: web (React frontend + FastAPI backend)
   → ✅ Structure Decision: Option 2 (Web application)
3. Evaluate Constitution Check section below
   → ✅ Simplicity maintained (UI component enhancement)
   → ✅ Update Progress Tracking: Initial Constitution Check
4. Execute Phase 0 → research.md
   → ✅ Complete - Technical decisions documented
5. Execute Phase 1 → contracts, data-model.md, quickstart.md, CLAUDE.md
   → ✅ Complete - Design artifacts generated
6. Re-evaluate Constitution Check section
   → ✅ All principles maintained, no violations
   → ✅ Update Progress Tracking: Post-Design Constitution Check
7. Plan Phase 2 → Describe task generation approach (DO NOT create tasks.md)
8. STOP - Ready for /tasks command
```

**IMPORTANT**: The /plan command STOPS at step 7. Phases 2-4 are executed by other commands:
- Phase 2: /tasks command creates tasks.md
- Phase 3-4: Implementation execution (manual or via tools)

## Summary
컨텍스트 허브 상세 페이지의 헤더 영역에 컨텍스트 ID(UUID) 복사 버튼을 추가하여 MCP 도구 사용 시 필요한 컨텍스트 식별자를 빠르게 클립보드로 복사할 수 있는 기능을 제공합니다. 사용자 요청에 따라 기존 액션 버튼들(Edit, Delete, Refresh) 가장 좌측에 "Copy" 버튼을 추가하며, 기존 버튼들보다 강조된 디자인을 적용합니다.

## Technical Context
**Language/Version**: TypeScript 5.x (React 18)  
**Primary Dependencies**: React, Framer Motion, Lucide React, Sonner (toast)  
**Storage**: N/A (클립보드 API 사용)  
**Testing**: Playwright (E2E tests)  
**Target Platform**: 웹 브라우저 (Chrome, Safari, Firefox)
**Project Type**: web - React frontend with FastAPI backend  
**Performance Goals**: <100ms 클릭 응답, 즉시 클립보드 복사  
**Constraints**: 클립보드 API 지원 환경, HTTPS 보안 컨텍스트 필요  
**Scale/Scope**: 기존 ContextDetailPage.tsx 컴포넌트 수정, 단일 버튼 추가

**User-Provided Details**: 
- 위치: 헤더 영역 우측 액션 버튼 영역의 가장 좌측
- 버튼명: "Copy"
- 디자인: 기존 버튼들보다 강조된 스타일
- 구현 방식: 기존 레이아웃에서 컴포넌트 분리 불필요, 하드코딩 가능

## Constitution Check
*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

**Simplicity**:
- Projects: 1 (frontend only - ContextDetailPage.tsx 수정)
- Using framework directly? ✅ (React hooks, navigator.clipboard API 직접 사용)
- Single data model? ✅ (context.id 속성만 사용)
- Avoiding patterns? ✅ (별도 서비스나 래퍼 클래스 없이 직접 구현)

**Architecture**:
- EVERY feature as library? ⚠️ (UI 컴포넌트 수정이므로 라이브러리화 불필요)
- Libraries listed: N/A (기존 컴포넌트 수정)
- CLI per library: N/A
- Library docs: N/A

**Testing (NON-NEGOTIABLE)**:
- RED-GREEN-Refactor cycle enforced? ✅ (Playwright E2E 테스트 먼저 작성)
- Git commits show tests before implementation? ✅ (계획됨)
- Order: Contract→Integration→E2E→Unit strictly followed? ✅
- Real dependencies used? ✅ (실제 브라우저 클립보드 API)
- Integration tests for: 컴포넌트 상호작용, 클립보드 API 통합
- FORBIDDEN: Implementation before test, skipping RED phase

**Observability**:
- Structured logging included? ✅ (console.log 및 toast 메시지)
- Frontend logs → backend? N/A (클라이언트 측 기능)
- Error context sufficient? ✅ (클립보드 실패 시 상세 오류 메시지)

**Versioning**:
- Version number assigned? 1.0.0 (새 기능)
- BUILD increments on every change? ✅
- Breaking changes handled? N/A (기존 기능에 영향 없음)

## Project Structure

### Documentation (this feature)
```
specs/001-context-id-uuid/
├── plan.md              # This file (/plan command output)
├── research.md          # Phase 0 output (/plan command)
├── data-model.md        # Phase 1 output (/plan command)
├── quickstart.md        # Phase 1 output (/plan command)
├── contracts/           # Phase 1 output (/plan command)
└── tasks.md             # Phase 2 output (/tasks command - NOT created by /plan)
```

### Source Code (repository root)
```
# Option 2: Web application (React frontend + FastAPI backend)
apps/frontend/
├── src/
│   ├── pages/
│   │   └── ContextDetailPage.tsx    # 🎯 Primary modification target
│   ├── utils/
│   │   └── deepLink.ts              # 🔍 Existing clipboard utility
│   └── tests/
│       └── e2e/
│           └── context-detail.spec.ts   # 🆕 New E2E tests

apps/backend/
└── [no changes needed]
```

**Structure Decision**: Option 2 - Web application (기존 React frontend 구조 활용)

## Phase 0: Outline & Research
1. **Extract unknowns from Technical Context** above:
   - 클립보드 API 브라우저 호환성 및 보안 요구사항
   - 기존 copyToClipboard 유틸리티 함수 활용 방안
   - Framer Motion 애니메이션 패턴 일관성 유지
   - 반응형 디자인 요구사항 (모바일/데스크탑)

2. **Generate and dispatch research agents**:
   ```
   Task: "Research clipboard API browser compatibility for React TypeScript"
   Task: "Find best practices for button emphasis design in existing codebase"
   Task: "Analyze existing copyToClipboard implementation in deepLink.ts"
   Task: "Review existing button animation patterns with Framer Motion"
   ```

3. **Consolidate findings** in `research.md` using format:
   - Decision: [what was chosen]
   - Rationale: [why chosen]
   - Alternatives considered: [what else evaluated]

**Output**: research.md with all technical decisions resolved

## Phase 1: Design & Contracts
*Prerequisites: research.md complete*

1. **Extract entities from feature spec** → `data-model.md`:
   - Context entity (id field)
   - ClipboardData interface
   - ButtonState interface (loading, success, error)

2. **Generate API contracts** from functional requirements:
   - No API endpoints needed (client-side only)
   - Component interface contracts for ContextDetailPage
   - Event handler contracts for copy functionality

3. **Generate contract tests** from contracts:
   - E2E test for button visibility
   - E2E test for copy functionality
   - E2E test for error handling
   - Tests must fail (no implementation yet)

4. **Extract test scenarios** from user stories:
   - 각 acceptance scenario → Playwright test case
   - Edge case handling → error scenario tests

5. **Update agent file incrementally** (O(1) operation):
   - Run `/scripts/bash/update-agent-context.sh cursor` for Cursor AI
   - Add React TypeScript context for clipboard functionality
   - Update recent changes with copy button implementation
   - Keep under 150 lines for token efficiency

**Output**: data-model.md, /contracts/*, failing E2E tests, quickstart.md, CLAUDE.md

## Phase 2: Task Planning Approach
*This section describes what the /tasks command will do - DO NOT execute during /plan*

**Task Generation Strategy**:
- Load `/templates/tasks-template.md` as base
- Generate tasks from Phase 1 design docs
- E2E test creation tasks [P]
- Component modification tasks
- Styling and animation tasks
- Error handling implementation tasks

**Ordering Strategy**:
- TDD order: E2E tests before implementation 
- Dependency order: Tests → Handler → Styling → Animation
- Mark [P] for parallel execution (독립적인 작업)

**Estimated Output**: 8-12 numbered, ordered tasks in tasks.md

**IMPORTANT**: This phase is executed by the /tasks command, NOT by /plan

## Phase 3+: Future Implementation
*These phases are beyond the scope of the /plan command*

**Phase 3**: Task execution (/tasks command creates tasks.md)  
**Phase 4**: Implementation (execute tasks.md following constitutional principles)  
**Phase 5**: Validation (run E2E tests, execute quickstart.md, cross-browser testing)

## Complexity Tracking
*Fill ONLY if Constitution Check has violations that must be justified*

현재 헌법 위반 사항 없음. 단순한 UI 컴포넌트 수정으로 모든 원칙을 준수합니다.

## Progress Tracking
*This checklist is updated during execution flow*

**Phase Status**:
- [x] Phase 0: Research complete (/plan command)
- [x] Phase 1: Design complete (/plan command)
- [x] Phase 2: Task planning complete (/plan command - describe approach only)
- [x] Phase 3: Tasks generated (/tasks command)
- [x] Phase 4: Implementation complete
- [x] Phase 5: Validation passed

**Gate Status**:
- [x] Initial Constitution Check: PASS
- [x] Post-Design Constitution Check: PASS
- [x] All NEEDS CLARIFICATION resolved
- [x] Complexity deviations documented (N/A)

---
*Based on Constitution v2.1.1 - See `/memory/constitution.md`*