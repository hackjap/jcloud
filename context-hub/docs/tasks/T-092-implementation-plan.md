---
title: 'T-092 구현 계획 — 실험실 메뉴 기본 레이아웃 & 네비게이션'
owner: frontend
status: draft
created: 2025-08-14
task-id: T-092
---

# T-092: 실험실 메뉴 기본 레이아웃 & 네비게이션 — 구현 계획

## 1) 요약

전역 레이아웃(`components/Layout.tsx`)은 변경하지 않는다. 헤더에 "LAB(실험실)" 메뉴를 추가하고, `/lab` 경로의 실험실 허브 페이지를 신설한다. 허브 페이지는 실험실 항목 목록(사이드 리스트 또는 카드 그리드)을 제공하며, 각 항목 클릭 시 기존 정의된 페이지 라우트로 이동한다(`react-router-dom` 기반).

## 2) 현황 분석

- 라우팅
  - `apps/frontend/src/App.tsx`에 다음 라우트가 정의되어 있음:
    - `/`, `/contexts`, `/context/:id`, `/context/:id/edit`, `/upload`, `/mcp-server`, `/graph-view`, `/documents-parser`, `/changelog`, `*`(404)
- 레이아웃/네비게이션
  - `components/Layout.tsx`는 전역 레이아웃이며, 이번 작업에서 변경 금지(불변 조건).
  - `components/Header.tsx`는 데스크톱/모바일 네비게이션 링크를 제공. 여기에 `LAB` 메뉴를 추가한다.
  - `components/Sidebar.tsx`는 전역 사이드바가 아니며 이번 작업 범위에서 수정하지 않는다.
- UI/스타일
  - TailwindCSS + shadcn/ui 사용 중(`button`, `card`, `tabs`, `alert` 등).

결론: 전역 레이아웃은 그대로 두고, 헤더에 `LAB` 메뉴를 추가하여 `/lab` 실험실 허브 페이지로 이동시키며, 허브에서 기존 라우트로 전환되는 탐색 경험을 제공한다.

## 3) 설계 & 아키텍처 결정

1. 변경 최소화(KISS): 전역 레이아웃 및 기존 페이지는 수정하지 않음.
2. 컴포넌트 역할
   - `Header`: `LAB` 메뉴 항목을 추가(데스크톱/모바일 모두).
   - `LabPage`(신규): 실험실 허브로, 카드/리스트 형태의 항목을 제공하고 클릭 시 기존 라우트로 이동.
   - `Layout`: 변경 금지.
3. 접근성/반응형
   - 헤더 메뉴는 키보드 탐색 및 포커스 표시 준수.
   - `LabPage`는 반응형 카드 그리드 또는 간단한 리스트로 구성.

## 4) 상세 작업

1. 헤더에 `LAB` 메뉴 추가
   - `components/Header.tsx`
     - 데스크톱 네비게이션 및 모바일 메뉴 모두에 `LAB` 링크 추가(`to="/lab"`).

2. 라우팅에 `/lab` 추가
   - `apps/frontend/src/App.tsx`
     - `<Route path="/lab" element={<LabPage />} />` 추가.

3. 실험실 허브 페이지 구현
   - `apps/frontend/src/pages/LabPage.tsx`(신규)
     - 간단한 헤더/설명과 함께 카드/리스트 컴포넌트 렌더링.
     - 항목(예): Contexts, Graph View, MCP Server, Document Parser, Changelog, Upload.
     - 각 항목 클릭 시 기존 라우트로 이동(`/contexts`, `/graph-view`, `/mcp-server`, `/documents-parser`, `/changelog`, `/upload`).
     - shadcn/ui의 `card`, `button`, `badge` 등을 활용.

4. 스타일/일관성
   - 전역 레이아웃/헤더 스타일을 준수하고, 허브 내부는 카드 그리드(반응형) 또는 리스트로 구성.

5. 테스트 전략
   - 유닛(RTL):
     - `Header`에 `LAB` 메뉴가 렌더링되는지 확인(데스크톱/모바일 조건 하에서).
     - `LabPage` 렌더 및 각 카드 클릭 시 `react-router-dom` 네비게이션 호출 확인.
   - E2E(Playwright):
     - `LAB` 메뉴 클릭 → `/lab` 진입 확인.
     - 허브 내 항목 클릭 시 해당 기존 라우트로 이동 확인.

## 5) 수용 기준(Acceptance Criteria)

- 레이아웃
  - 전역 레이아웃(`components/Layout.tsx`)은 변경 없음.
  - 헤더에 `LAB` 메뉴가 추가되어 있으며, 클릭 시 `/lab`으로 이동.
- 네비게이션
  - `LabPage` 내 항목 클릭 시 기존 라우트로 전환(`react-router-dom`), 전체 리로드 없음.
- 테스트
  - RTL: 헤더 `LAB` 렌더/작동, `LabPage` 항목 네비게이션 검증.
  - Playwright: `/lab` 진입 및 항목 네비게이션 동작.

## 6) 리스크 & 대응

- 리스크: 헤더 메뉴 추가로 네비게이션 항목 과밀.
  - 대응: `LAB`은 단일 엔트리만 추가하고, 세부 항목은 `/lab` 허브로 위임.
- 리스크: 헤더/사이드바에 중복 링크로 인한 UX 혼선.
  - 대응: 현재 단계에서는 병행 유지, 추후 공용 네비게이션 소스(단일 설정)로 통합.

## 7) 범위 외(Out of Scope)

- 새로운 페이지/라우트 추가는 제외(기존 라우트만 사용).
- 모바일 오프캔버스 사이드바 제스처/애니메이션(후속 과제).

## 8) 작업 체크리스트

- [ ] `components/Header.tsx`에 `LAB` 메뉴 추가(데스크톱/모바일)
- [ ] `apps/frontend/src/App.tsx`에 `/lab` 라우트 추가
- [ ] `apps/frontend/src/pages/LabPage.tsx` 구현(허브 + 카드/리스트)
- [ ] RTL 유닛 테스트 추가(헤더, LabPage 네비게이션)
- [ ] Playwright E2E 추가(`/lab` 진입 및 항목 이동)

## 9) 참고 파일

- `apps/frontend/src/App.tsx`
- `apps/frontend/src/components/Layout.tsx`
- `apps/frontend/src/components/Header.tsx`
- `apps/frontend/src/pages/LabPage.tsx`(신규)
- `apps/frontend/src/components/ui/*`


## 실험실 기능 아이디어 
다음 기능들을 LAB에 넣으면 가치·실험 난이도·확장성 측면에서 효과적입니다. 각 항목은 제안 배지(Status)와 핵심 가치만 간단히 정리했습니다.
Vector Search Inspector (BETA): 문서 임베딩 미리보기, 쿼리-TopK 유사도 히트맵, false positive/negative 태깅
Prompt/Context Playground (BETA): 선택 문서/태그로 컨텍스트 구성 → 프롬프트 실험, 답변/근거 비교 A/B
MCP Audit Logs (BETA): 요청/응답 페이로드, 지연 시간, 에러 비율, 호출 상관관계(트레이스) 대시보드
Context Quality Analyzer (BETA): 마크다운 품질 점검(헤딩 구조, 링크 죽음, 표/코드 블록 비율), 개선 가이드
Search Relevance Tuner (BETA): 쿼리 로그 기반 랭킹 피드백(클릭/체류/정답 여부)으로 가중치 조정
Changelog Diff Viewer (LIVE+): 버전 간 바뀐 섹션 자동 하이라이트, API 스니펫 비교, 브레이킹 체커
Content Auto-tagging (BETA): 문서에 주제/팀/스택 태그 추천, 확정 시 일괄 적용
Performance Profiler (BETA): API/검색/MCP 단계별 P95/판별도, 병목 구간 탐지
Importers Hub (SOON): GitHub/Confluence/Google Drive에서 마크다운 일괄 수집·동기화(드라이런 지원)
Dataset Versioning (SOON): 컨텍스트 스냅샷 생성/롤백, 실험별 데이터 고정
Rule Template Builder (BETA): MCP Rule 템플릿 편집/미리보기, 변수 주입, 호환성 검사
Real-time Notes & Comments (SOON): 문서 섹션 단위 핀/코멘트, 멘션, 이력
Access Policy Simulator (SOON): RLS/권한 시뮬레이션 – 특정 역할에서 보이는 컨텍스트 미리보기
Broken Link & Media Checker (LIVE+): 주기 점검 및 자동 PR 생성(링크 수정 제안)
Backup/Restore Console (SOON): 문서/메타/임베딩 백업 스케줄·복구 가이드
원하시면 위 항목 중 우선순위로 BETA 4개(Vector Search, Playground, Audit Logs, Quality Analyzer)부터 /lab에 카드로 추가하고, 나머지는 SOON으로 표시해 로드맵 가시성을 높이겠습니다