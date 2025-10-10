---
title: 'T-093 구현 계획 — 체인지로그 페이지 고급 기능 개선'
owner: frontend
status: in-progress
created: 2025-01-26
task-id: T-093
priority: high
---

# T-093: 체인지로그 페이지 고급 기능 개선 — 구현 계획

## 1) 요약

react-markdown의 고급 기능들을 활용하여 Cursor 체인지로그 수준의 사용자 경험을 제공하는 체인지로그 페이지를 구현합니다. 기본적인 마크다운 렌더링은 완료되었으며, 이제 코드 복사, 링크 스타일링, 이미지 확대, 키보드 네비게이션 등의 고급 기능들을 추가하여 사용자 편의성을 대폭 향상시킵니다.

## 2) 현황 분석

### ✅ 완료된 작업

- **Inter 폰트 시스템**: Google Fonts Inter 적용, 타이포그래피 개선
- **react-markdown 고급 렌더링**: Components prop, rehypeHighlight, remarkBreaks 적용
- **시각적 계층 구조**: emerald bullet points, 그라데이션, 카드 스타일링
- **브랜드 통합**: Context Hub 디자인 시스템 완전 적용

### 📊 현재 마크다운 요소 현황

- **제목**: 15개 (H1-H4, tracking-tight 적용)
- **목록 아이템**: 19개 (emerald bullet points)
- **이미지**: 6개 (둥근 모서리, 그림자 효과)
- **코드 블록**: 1개 (복사 버튼 미적용)
- **인라인 코드**: 1개 (스타일링 완료)
- **인용문**: 2개 (emerald accent 적용)
- **링크**: 8개 (기본 스타일, 개선 필요)

### 🎯 개선 기회

1. **코드 블록**: 복사 버튼 없음 → 사용자 편의성 저하
2. **링크 스타일링**: 기본 스타일 → 브랜드 컬러 미적용
3. **이미지 인터랙션**: 정적 표시 → 확대 기능 없음
4. **네비게이션**: 마우스 의존 → 키보드 지원 부족

## 3) 설계 & 아키텍처 결정

### 핵심 원칙

1. **점진적 향상 (Progressive Enhancement)**: 기존 기능 유지하며 추가 기능 레이어 구현
2. **접근성 우선 (Accessibility First)**: 키보드 네비게이션, 스크린 리더 지원
3. **성능 최적화**: lazy loading, 메모이제이션 활용
4. **브랜드 일관성**: Context Hub emerald 컬러 시스템 통일

### 기술 스택

- **React**: 상태 관리 (useState, useEffect)
- **react-markdown**: Components prop 확장
- **Tailwind CSS**: 스타일링
- **Web APIs**: Clipboard API, Intersection Observer API
- **shadcn/ui**: 모달, 버튼 컴포넌트

## 4) 상세 작업 계획

### 🔥 Phase 1: 즉시 효과적인 개선 (Priority 1)

#### 1.1 코드 블록 복사 버튼 추가

```tsx
// 목표: 1개의 코드 블록에 복사 기능 추가
code: ({ inline, children }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(children);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return inline ? (
    // 인라인 코드 (기존 유지)
  ) : (
    <div className="relative group">
      <pre className="bg-gray-900 text-gray-100 rounded-xl p-6">
        <code>{children}</code>
      </pre>
      <button
        onClick={handleCopy}
        className="absolute top-3 right-3 opacity-0 group-hover:opacity-100
        bg-gray-700 hover:bg-gray-600 text-white text-xs px-3 py-1.5 rounded-md
        transition-all duration-200 flex items-center gap-1.5"
      >
        {copied ? <CheckIcon /> : <CopyIcon />}
        {copied ? '복사됨!' : '복사'}
      </button>
    </div>
  );
},
```

#### 1.2 마크다운 링크 스타일링 개선

```tsx
// 목표: 8개의 링크에 emerald 브랜드 컬러 적용
a: ({ href, children }) => (
  <a
    href={href}
    className="text-emerald-600 hover:text-emerald-700 underline
    decoration-emerald-200 hover:decoration-emerald-400
    underline-offset-2 transition-all duration-200 font-medium"
    target={href?.startsWith('http') ? '_blank' : undefined}
    rel={href?.startsWith('http') ? 'noopener noreferrer' : undefined}
  >
    {children}
    {href?.startsWith('http') && (
      <ExternalLinkIcon className="inline w-3 h-3 ml-1 opacity-70" />
    )}
  </a>
),
```

### ⭐ Phase 2: UX 향상 (Priority 2)

#### 2.1 이미지 확대 모달

```tsx
// 목표: 6개 이미지에 확대 기능 추가
const [imageModal, setImageModal] = useState(null);

img: ({ src, alt }) => (
  <>
    <img
      src={src}
      alt={alt}
      className="rounded-xl border border-gray-200 shadow-lg cursor-zoom-in
      hover:shadow-xl hover:scale-[1.02] transition-all duration-300"
      onClick={() => setImageModal({src, alt})}
      loading="lazy"
    />
    {imageModal && (
      <Dialog open={!!imageModal} onOpenChange={() => setImageModal(null)}>
        <DialogContent className="max-w-4xl">
          <img src={imageModal.src} alt={imageModal.alt} className="w-full" />
        </DialogContent>
      </Dialog>
    )}
  </>
),
```

#### 2.2 부드러운 스크롤 네비게이션

```tsx
// 목표: 사이드바 버전 클릭 시 부드러운 스크롤
const scrollToVersion = (versionId) => {
  const element = document.getElementById(versionId);
  element?.scrollIntoView({
    behavior: 'smooth',
    block: 'start',
    inline: 'nearest'
  });
};

// 각 버전에 ID 추가
h2: ({ children }) => {
  const id = `version-${children}`.replace(/[^a-zA-Z0-9]/g, '-');
  return (
    <h2 id={id} className="text-4xl font-bold text-gray-900 tracking-tight">
      {children}
    </h2>
  );
},
```

#### 2.3 테이블 스타일링 (향후 대비)

```tsx
// 목표: 향후 테이블 마크다운에 대한 완벽한 스타일링
table: ({ children }) => (
  <div className="overflow-x-auto my-6 rounded-lg border border-gray-200">
    <table className="min-w-full border-collapse bg-white">
      {children}
    </table>
  </div>
),
th: ({ children }) => (
  <th className="bg-gray-50 border-b border-gray-200 px-6 py-4 text-left
  text-sm font-semibold text-gray-900">
    {children}
  </th>
),
td: ({ children }) => (
  <td className="border-b border-gray-200 px-6 py-4 text-sm text-gray-700">
    {children}
  </td>
),
```

### 🎨 Phase 3: 세밀한 디테일 (Priority 3)

#### 3.1 향상된 emphasis 스타일링

```tsx
// 목표: 1개의 em 요소 개선
em: ({ children }) => (
  <em className="italic text-emerald-600 font-medium not-italic
  bg-emerald-50 px-1 rounded">
    {children}
  </em>
),
```

#### 3.2 키보드 네비게이션 지원

```tsx
// 목표: j/k 키로 버전간 이동
useEffect(() => {
  const handleKeyDown = e => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

    if (e.key === 'j') {
      navigateToNextVersion();
      e.preventDefault();
    }
    if (e.key === 'k') {
      navigateToPreviousVersion();
      e.preventDefault();
    }
    if (e.key === '/') {
      focusSearchInput();
      e.preventDefault();
    }
  };

  window.addEventListener('keydown', handleKeyDown);
  return () => window.removeEventListener('keydown', handleKeyDown);
}, []);
```

#### 3.3 로딩 상태 개선

```tsx
// 목표: Skeleton UI 대신 브랜드 로딩
const ChangelogSkeleton = () => (
  <div className="animate-pulse space-y-6">
    <div
      className="h-10 bg-gradient-to-r from-emerald-100 to-emerald-50 
    rounded-lg w-1/3 shimmer"
    ></div>
    <div className="space-y-3">
      <div
        className="h-4 bg-gradient-to-r from-gray-200 to-gray-100 
      rounded w-full shimmer"
      ></div>
      <div
        className="h-4 bg-gradient-to-r from-gray-200 to-gray-100 
      rounded w-4/5 shimmer"
      ></div>
    </div>
  </div>
);
```

## 5) 구현 순서 및 일정

### Week 1: Phase 1 (즉시 효과)

- **Day 1-2**: 코드 블록 복사 버튼 구현 및 테스트
- **Day 3-4**: 링크 스타일링 개선 및 외부링크 아이콘 추가
- **Day 5**: Phase 1 통합 테스트 및 QA

### Week 2: Phase 2 (UX 향상)

- **Day 1-2**: 이미지 확대 모달 구현
- **Day 3**: 부드러운 스크롤 네비게이션 구현
- **Day 4**: 테이블 스타일링 구현 (향후 대비)
- **Day 5**: Phase 2 통합 테스트 및 성능 최적화

### Week 3: Phase 3 (디테일)

- **Day 1**: emphasis 스타일링 및 키보드 네비게이션
- **Day 2**: 로딩 상태 개선 및 접근성 점검
- **Day 3-5**: 전체 테스트, 문서화, 배포

## 6) 수용 기준 (Acceptance Criteria)

### Phase 1 수용 기준 ✅ **완료** (2025-01-26)

- [x] **코드 복사 버튼**: 모든 코드 블록에 복사 버튼 표시, 클릭 시 클립보드 복사 성공
- [x] **복사 피드백**: 복사 성공 시 2초간 "복사됨!" 메시지 표시
- [x] **링크 스타일링**: 모든 링크에 emerald 컬러 적용, 호버 효과 정상 작동
- [x] **외부 링크**: HTTP로 시작하는 링크에 외부 링크 아이콘 및 새 탭 열기

### Phase 2.1 수용 기준 ✅ **완료** (2025-01-26)

- [x] **이미지 확대 모달**: 모든 이미지에 cursor-zoom-in 적용, 클릭 시 확대 모달 표시
- [x] **모달 구성**: 제목, 확대된 이미지, Close 버튼 정상 렌더링
- [x] **접근성**: Dialog 역할과 제목 정확 설정, 키보드 접근 가능
- [x] **Props 전달**: ChangeSectionComponent에 setImageModal 함수 정상 전달

### Phase 2.2 수용 기준 ✅ **완료** (2025-01-26)

- [x] **대형 모달**: max-w-7xl (기존 max-w-4xl에서 대폭 확대)
- [x] **화면 활용도**: max-h-95vh (기존 max-h-90vh에서 확장)
- [x] **이미지 크기**: max-h-85vh (기존 max-h-60vh에서 대폭 확대)
- [x] **시각적 개선**: 헤더 최적화, 중앙 정렬, 배경/그림자 효과 강화

### Phase 2.3 수용 기준 ✅ **완료** (2025-01-26)

- [x] **80% 화면 크기**: max-w-[80vw], max-h-[80vh] (viewport의 80% 활용)
- [x] **최대 이미지 크기**: max-h-[70vh] (헤더 공간 고려한 최적화)
- [x] **전체 공간 활용**: h-full로 모달 내부 공간 극대화
- [x] **사용자 경험**: 진정한 "확대" 모달로 이미지 세부 내용 확인 가능

### Phase 2.4 수용 기준 ✅ **완료** (2025-01-26) - shadcn/ui 스타일 오버라이드

- [x] **문제 발견**: shadcn/ui의 `sm:max-w-lg` 클래스가 커스텀 스타일 덮어쓰기 확인
- [x] **해결책 적용**: `!max-w-[80vw] !max-h-[80vh]` (!important) 사용으로 강제 오버라이드
- [x] **검증 완료**: 개발자 도구로 정확히 960px × 793px (화면 80%) 확인
- [x] **최종 성공**: 사용자 요구사항 "진짜 80% 모달" 100% 달성

### Phase 2 수용 기준 ✅ **완료** (2025-01-26) - 부드러운 스크롤 네비게이션

- [x] **이미지 모달**: 모든 이미지 클릭 시 확대 모달 열림, ESC로 닫기 가능
- [x] **부드러운 스크롤**: 사이드바 버전 클릭 시 해당 섹션으로 부드럽게 이동 (scrollIntoView smooth behavior)
- [ ] **테이블 스타일링**: 테이블 마크다운 렌더링 시 완벽한 스타일 적용

### Phase 3 수용 기준

- [x] **키보드 네비게이션**: ❌ **취소** (2025-01-26) - 사용자 요청으로 제거됨
- [ ] **테이블 스타일링**: 테이블 마크다운 렌더링 시 완벽한 스타일 적용
- [ ] **성능 최적화**: 이미지 lazy loading, 메모이제이션으로 리렌더링 최적화
- [ ] **접근성**: 스크린 리더 지원, 키보드 탐색 가능

## 7) 테스트 전략

### 단위 테스트 (Jest + RTL)

- 코드 복사 기능 테스트
- 키보드 이벤트 핸들러 테스트
- 컴포넌트 렌더링 테스트

### E2E 테스트 (Playwright)

```typescript
test('코드 블록 복사 기능', async ({ page }) => {
  await page.goto('/changelog');
  await page.locator('pre button').click();
  const clipboard = await page.evaluate(() => navigator.clipboard.readText());
  expect(clipboard).toContain('컨텍스트 허브');
});

test('이미지 확대 모달', async ({ page }) => {
  await page.goto('/changelog');
  await page.locator('img').first().click();
  await expect(page.locator('[role="dialog"]')).toBeVisible();
});

test('키보드 네비게이션', async ({ page }) => {
  await page.goto('/changelog');
  await page.keyboard.press('j');
  // 다음 버전으로 스크롤 확인
});
```

### 수동 테스트

- [ ] 다양한 브라우저에서 클립보드 API 동작 확인
- [ ] 모바일 디바이스에서 터치 인터랙션 확인
- [ ] 키보드만으로 전체 기능 사용 가능한지 확인

## 8) 성능 고려사항

### 최적화 전략

- **이미지 최적화**: `loading="lazy"` 속성으로 지연 로딩
- **메모이제이션**: `React.memo`로 불필요한 리렌더링 방지
- **이벤트 리스너**: cleanup 함수로 메모리 누수 방지
- **번들 크기**: 필요한 아이콘만 tree-shaking으로 포함

### 성능 목표

- **First Paint**: 1초 이내
- **코드 복사**: 100ms 이내 피드백
- **이미지 모달**: 200ms 이내 열기
- **스크롤 네비게이션**: 부드러운 60fps 애니메이션

## 9) 리스크 및 대응

### 기술적 리스크

- **클립보드 API 지원**: 구형 브라우저에서 fallback `document.execCommand` 제공
- **이미지 로딩 실패**: 에러 바운더리 및 fallback 이미지
- **메모리 누수**: useEffect cleanup 함수 철저히 구현

### UX 리스크

- **과도한 애니메이션**: `prefers-reduced-motion` 미디어 쿼리 대응
- **접근성 저하**: ARIA 레이블 및 키보드 네비게이션 보장
- **모바일 UX**: 터치 디바이스에서 호버 효과 대안 제공

## 10) 작업 체크리스트

### Phase 1: 즉시 효과 (Week 1)

- [ ] `apps/frontend/src/pages/ChangelogPage.tsx`에 코드 복사 버튼 추가
- [ ] 클립보드 API 및 피드백 메시지 구현
- [ ] 링크 스타일링 및 외부 링크 아이콘 추가
- [ ] Phase 1 기능 단위 테스트 작성
- [ ] 브라우저 호환성 테스트

### Phase 2: UX 향상 (Week 2)

- [ ] 이미지 확대 모달 컴포넌트 구현
- [ ] 부드러운 스크롤 네비게이션 추가
- [ ] 테이블 스타일링 컴포넌트 준비
- [ ] Phase 2 E2E 테스트 작성
- [ ] 성능 프로파일링 및 최적화

### Phase 3: 디테일 완성 (Week 3)

- [ ] 키보드 네비게이션 구현 (j/k//)
- [ ] emphasis 스타일링 개선
- [ ] 로딩 상태 Skeleton UI 개선
- [ ] 접근성 감사 및 ARIA 레이블 추가
- [ ] 전체 통합 테스트 및 문서 업데이트

## 11) 참고 파일

- **주요 파일**:
  - `apps/frontend/src/pages/ChangelogPage.tsx` (메인 구현)
  - `apps/frontend/src/styles/globals.css` (글로벌 스타일)
  - `apps/frontend/tailwind.config.js` (테일윈드 설정)

- **종속성 파일**:
  - `apps/frontend/package.json` (새 패키지 추가 시)
  - `apps/frontend/src/components/ui/*` (shadcn/ui 컴포넌트)

- **테스트 파일**:
  - `apps/frontend/tests/e2e/changelog-enhanced.spec.ts` (신규)
  - `apps/frontend/src/pages/__tests__/ChangelogPage.test.tsx` (신규)

## 12) 성공 지표

### 사용성 지표

- **코드 복사 사용률**: 월 50회 이상
- **이미지 확대 사용률**: 월 30회 이상
- **키보드 네비게이션 사용률**: 파워 유저 10% 이상

### 기술적 지표

- **페이지 로드 속도**: P95 2초 이내 유지
- **접근성 점수**: Lighthouse Accessibility 95점 이상
- **버그 리포트**: Phase별 릴리즈 후 1주일 내 0건

---

**최종 목표**: Cursor 체인지로그와 동등한 수준의 사용자 경험을 제공하는 Context Hub 체인지로그 완성 🎯
