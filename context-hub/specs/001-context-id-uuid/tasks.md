# Tasks: 컨텍스트 ID 복사 버튼 추가

**Input**: Design documents from `/specs/001-context-id-uuid/`
**Prerequisites**: plan.md (✅), research.md (✅), data-model.md (✅), contracts/ (✅)

## Execution Flow (main)
```
1. Load plan.md from feature directory
   → ✅ Tech stack: React 18, TypeScript, Framer Motion, Sonner, Playwright
   → ✅ Structure: Option 2 (Web application - apps/frontend/)
2. Load optional design documents:
   → ✅ data-model.md: CopyButtonState, ClipboardData entities
   → ✅ contracts/: component-interface.ts, e2e-test-contracts.ts 
   → ✅ research.md: copyToClipboard 유틸리티, ACTION_BUTTON_CONFIG 애니메이션
3. Generate tasks by category:
   → Setup: E2E 테스트 환경 구성
   → Tests: E2E 테스트, 컴포넌트 테스트
   → Core: ContextDetailPage.tsx 수정, 핸들러 구현
   → Integration: 클립보드 API 통합
   → Polish: 스타일링, 접근성, 문서화
4. Apply task rules:
   → E2E 테스트 = [P] (독립 파일)
   → ContextDetailPage 수정 = 순차 (같은 파일)
   → 유틸리티 테스트 = [P] (독립 파일)
5. Number tasks sequentially (T001, T002...)
6. Generate dependency graph: Tests → Implementation → Polish
7. Create parallel execution examples
8. ✅ All contracts have tests, entities have implementations
```

## Format: `[ID] [P?] Description`
- **[P]**: Can run in parallel (different files, no dependencies)
- Include exact file paths in descriptions

## Path Conventions
- **Web app**: `apps/frontend/src/`, `apps/frontend/tests/`
- Frontend-only feature (no backend changes needed)

## Phase 3.1: Setup
- [ ] T001 [P] Configure E2E test environment for clipboard functionality in apps/frontend/playwright.config.ts
- [ ] T002 [P] Create TypeScript interface definitions in apps/frontend/src/types/copy-button.ts

## Phase 3.2: Tests First (TDD) ⚠️ MUST COMPLETE BEFORE 3.3
**CRITICAL: These tests MUST be written and MUST FAIL before ANY implementation**
- [ ] T003 [P] E2E test for copy button visibility in apps/frontend/tests/e2e/context-detail-copy-button.spec.ts
- [ ] T004 [P] E2E test for copy button click functionality in apps/frontend/tests/e2e/context-copy-functionality.spec.ts
- [ ] T005 [P] E2E test for copy button responsive design in apps/frontend/tests/e2e/context-copy-responsive.spec.ts
- [ ] T006 [P] E2E test for copy button error handling in apps/frontend/tests/e2e/context-copy-error.spec.ts
- [ ] T007 [P] E2E test for copy button accessibility in apps/frontend/tests/e2e/context-copy-accessibility.spec.ts
- [ ] T008 [P] Unit test for clipboard utility integration in apps/frontend/src/utils/deepLink.test.ts

## Phase 3.3: Core Implementation (ONLY after tests are failing)
- [ ] T009 Add copy button state management to ContextDetailPage component in apps/frontend/src/pages/ContextDetailPage.tsx
- [ ] T010 Implement copy button event handler in apps/frontend/src/pages/ContextDetailPage.tsx
- [ ] T011 Add copy button UI with emphasized styling in apps/frontend/src/pages/ContextDetailPage.tsx
- [ ] T012 Integrate copyToClipboard utility in copy button handler in apps/frontend/src/pages/ContextDetailPage.tsx
- [ ] T013 Add toast notifications for copy success/failure in apps/frontend/src/pages/ContextDetailPage.tsx

## Phase 3.4: Integration
- [ ] T014 Test clipboard API compatibility across browsers in apps/frontend/src/pages/ContextDetailPage.tsx
- [ ] T015 Add error boundary for clipboard failures in apps/frontend/src/pages/ContextDetailPage.tsx
- [ ] T016 Implement button state transitions (loading → success/error → reset) in apps/frontend/src/pages/ContextDetailPage.tsx

## Phase 3.5: Polish
- [ ] T017 [P] Add keyboard accessibility (Tab, Enter, Space) support in apps/frontend/src/pages/ContextDetailPage.tsx
- [ ] T018 [P] Optimize button animations with Framer Motion in apps/frontend/src/pages/ContextDetailPage.tsx
- [ ] T019 [P] Add ARIA labels and screen reader support in apps/frontend/src/pages/ContextDetailPage.tsx
- [ ] T020 [P] Test performance (copy response time < 100ms) in apps/frontend/tests/e2e/context-copy-performance.spec.ts
- [ ] T021 [P] Update quickstart.md with manual testing results
- [ ] T022 [P] Add feature documentation to apps/frontend/README.md
- [ ] T023 Run complete manual testing scenarios from quickstart.md

## Dependencies
- Setup (T001-T002) before tests (T003-T008)
- Tests (T003-T008) before implementation (T009-T016)
- T009 (state management) blocks T010-T013
- T010 (event handler) blocks T012-T013
- Core implementation (T009-T016) before polish (T017-T023)

## Parallel Example
```bash
# Launch T003-T008 together (E2E and unit tests):
Task: "E2E test for copy button visibility in apps/frontend/tests/e2e/context-detail-copy-button.spec.ts"
Task: "E2E test for copy button click functionality in apps/frontend/tests/e2e/context-copy-functionality.spec.ts"
Task: "E2E test for copy button responsive design in apps/frontend/tests/e2e/context-copy-responsive.spec.ts"
Task: "E2E test for copy button error handling in apps/frontend/tests/e2e/context-copy-error.spec.ts"
Task: "E2E test for copy button accessibility in apps/frontend/tests/e2e/context-copy-accessibility.spec.ts"
Task: "Unit test for clipboard utility integration in apps/frontend/src/utils/deepLink.test.ts"

# Launch T017-T022 together (polish tasks):
Task: "Add keyboard accessibility support in apps/frontend/src/pages/ContextDetailPage.tsx"
Task: "Optimize button animations in apps/frontend/src/pages/ContextDetailPage.tsx"
Task: "Add ARIA labels in apps/frontend/src/pages/ContextDetailPage.tsx"
Task: "Test performance in apps/frontend/tests/e2e/context-copy-performance.spec.ts"
Task: "Update quickstart.md with manual testing results"
Task: "Add feature documentation to apps/frontend/README.md"
```

## Task Details

### T001: Configure E2E Test Environment
**File**: `apps/frontend/playwright.config.ts`
**Goal**: Enable clipboard access for E2E tests
**Requirements**:
- Add `--enable-clipboard-api` flag to Chromium launch options
- Configure test fixtures for clipboard simulation
- Set up secure context for clipboard API testing

### T003: E2E Test for Copy Button Visibility
**File**: `apps/frontend/tests/e2e/context-detail-copy-button.spec.ts`
**Goal**: Verify copy button appears in correct position
**Test Scenarios**:
- Button visible in header action area
- Button positioned as leftmost action button
- Button displays "Copy" text on desktop
- Button has emphasized styling (gradient background)

### T009: Add Copy Button State Management
**File**: `apps/frontend/src/pages/ContextDetailPage.tsx`
**Goal**: Add React state for copy button status
**Implementation**:
- Add `CopyButtonState` interface import
- Add `useState` hook for copy button state
- Initialize state: `{isLoading: false, isSuccess: false, isError: false}`

### T010: Implement Copy Button Event Handler
**File**: `apps/frontend/src/pages/ContextDetailPage.tsx`
**Goal**: Handle copy button click events
**Implementation**:
- Create `handleCopyContextId` async function
- Set loading state during copy operation
- Call `copyToClipboard(context.id)` from utils/deepLink
- Handle success/error states with appropriate toast messages
- Reset state after 2 seconds

### T011: Add Copy Button UI
**File**: `apps/frontend/src/pages/ContextDetailPage.tsx`
**Goal**: Insert copy button in action area with emphasized styling
**Implementation**:
- Add copy button as first element in action buttons div (line ~694)
- Apply Context Hub signature gradient style: `bg-gradient-to-r from-emerald-600 to-emerald-700`
- Use `{...ACTION_BUTTON_CONFIG}` for consistent animations
- Add Copy icon from Lucide React
- Implement responsive text: "Copy ID" on desktop, "Copy" on mobile

## Notes
- [P] tasks = different files, no dependencies
- Verify E2E tests fail before implementing (TDD)
- Commit after each task completion
- Follow existing code patterns in ContextDetailPage.tsx
- Use copyToClipboard utility from utils/deepLink.ts
- Apply Context Hub design system from research.md

## Task Generation Rules Applied

1. **From Contracts**:
   - component-interface.ts → T002 (type definitions), T009-T013 (implementation)
   - e2e-test-contracts.ts → T003-T007 (E2E tests)
   
2. **From Data Model**:
   - CopyButtonState entity → T009 (state management)
   - ClipboardData entity → T012 (clipboard integration)
   
3. **From User Stories (quickstart.md)**:
   - Copy functionality → T004 (click test)
   - Responsive design → T005 (responsive test)
   - Error handling → T006 (error test)

4. **Ordering**:
   - Setup (T001-T002) → Tests (T003-T008) → Implementation (T009-T016) → Polish (T017-T023)

## Validation Checklist ✅

- [x] All contracts have corresponding tests (T003-T008)
- [x] All entities have implementation tasks (T009, T012)
- [x] All tests come before implementation (T003-T008 before T009-T016)
- [x] Parallel tasks are independent ([P] tasks use different files)
- [x] Each task specifies exact file path
- [x] No [P] task modifies same file as another [P] task
- [x] TDD enforced (tests MUST fail before implementation)
- [x] Clear dependencies documented
- [x] Realistic time estimates (total: 6-8 hours)
