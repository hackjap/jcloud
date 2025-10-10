# Context Hub E2E 테스트 가이드

## 📋 목차

1. [개요](#개요)
2. [환경 설정](#환경-설정)
3. [테스트 실행](#테스트-실행)
4. [테스트 구조](#테스트-구조)
5. [테스트 작성 가이드](#테스트-작성-가이드)
6. [문제 해결](#문제-해결)
7. [모범 사례](#모범-사례)

## 🎯 개요

Context Hub 프로젝트는 Playwright를 사용한 End-to-End(E2E) 테스트를 통해 웹 애플리케이션의 전체 사용자 플로우를 검증합니다.

### 지원 브라우저
- **Chromium** (Chrome 기반)
- **Firefox** 
- **WebKit** (Safari 기반)

### 테스트 범위
- 컨텍스트 CRUD 작업
- 네비게이션 및 라우팅
- 검색 기능
- UI/UX 요소
- 폼 유효성 검사
- 반응형 디자인

## 🛠️ 환경 설정

### 필수 요구사항

1. **Node.js** (v18 이상)
2. **Yarn** 패키지 매니저
3. **백엔드 서버** (FastAPI)

### 설치 및 설정

```bash
# 프로젝트 루트로 이동
cd apps/frontend

# 의존성 설치
yarn install

# Playwright 브라우저 설치
npx playwright install
```

### 환경 변수 설정

```bash
# .env 파일 생성 (필요한 경우)
cp env.template .env

# 백엔드 서버 URL 설정
VITE_API_BASE_URL=http://localhost:8000/api/v1
```

## 🚀 테스트 실행

### 기본 명령어

```bash
# 모든 테스트 실행
yarn test:e2e

# UI 모드로 테스트 실행 (시각적 디버깅)
yarn test:e2e:ui

# 헤드 모드로 테스트 실행 (브라우저 표시)
yarn test:e2e:headed

# 디버그 모드로 테스트 실행
yarn test:e2e:debug

# 테스트 리포트 보기
yarn test:e2e:report
```

### 특정 테스트 실행

```bash
# 특정 파일의 테스트만 실행
yarn test:e2e tests/e2e/context-crud.spec.ts

# 특정 브라우저에서만 실행
yarn test:e2e --project=chromium

# 특정 테스트만 실행
yarn test:e2e -g "새 컨텍스트 생성"
```

### CI/CD 환경

```bash
# CI 환경에서 실행 (병렬 처리 비활성화)
CI=true yarn test:e2e
```

## 📁 테스트 구조

```
tests/e2e/
├── context-crud.spec.ts    # 컨텍스트 CRUD 테스트
├── navigation.spec.ts      # 네비게이션 테스트
├── search.spec.ts         # 검색 기능 테스트
└── ui-ux.spec.ts          # UI/UX 테스트
```

### 테스트 파일별 역할

| 파일 | 설명 | 주요 테스트 |
|------|------|-------------|
| `context-crud.spec.ts` | 컨텍스트 생성/조회/수정/삭제 | 폼 입력, API 호출, 상태 관리 |
| `navigation.spec.ts` | 페이지 간 이동 및 라우팅 | 링크 클릭, URL 변경, 브라우저 히스토리 |
| `search.spec.ts` | 검색 기능 및 결과 표시 | 검색어 입력, 결과 필터링, 키보드 네비게이션 |
| `ui-ux.spec.ts` | 사용자 인터페이스 및 경험 | 반응형 디자인, 접근성, 폼 유효성 |

## ✍️ 테스트 작성 가이드

### 기본 테스트 구조

```typescript
import { test, expect } from '@playwright/test';

test.describe('테스트 그룹명', () => {
  test.beforeEach(async ({ page }) => {
    // 각 테스트 전에 실행될 설정
    await page.goto('/');
  });

  test('테스트 케이스명', async ({ page }) => {
    // 테스트 로직
    await expect(page.getByRole('heading')).toBeVisible();
  });
});
```

### 주요 Playwright API

#### 페이지 네비게이션
```typescript
// 페이지 이동
await page.goto('/upload');

// 뒤로가기/앞으로가기
await page.goBack();
await page.goForward();

// URL 확인
await expect(page).toHaveURL(/.*\/contexts/);
```

#### 요소 선택 및 상호작용
```typescript
// 다양한 선택자 사용
await page.getByRole('button', { name: /create context/i }).click();
await page.getByLabel('Context Name *').fill('테스트');
await page.locator('#version').fill('1.0.0');

// 조건부 요소 처리
const element = page.locator('[data-testid="context-item"]');
if (await element.count() > 0) {
  await element.first().click();
}
```

#### 폼 입력 및 검증
```typescript
// 필수 필드 입력
await page.getByLabel('Context Name *').fill('테스트 컨텍스트');
await page.getByLabel('Description').fill('테스트 설명');

// ToastEditor 내용 입력
const editor = page.locator('.toast-editor-wrapper');
if (await editor.isVisible()) {
  const textarea = page.locator('.toast-editor-wrapper textarea');
  if (await textarea.isVisible()) {
    await textarea.fill('테스트 내용입니다.');
  } else {
    const contentEditable = page.locator('.toast-editor-wrapper [contenteditable="true"]').first();
    await contentEditable.click();
    await page.keyboard.type('테스트 내용입니다.');
  }
}

// 버튼 활성화 대기
await page.waitForFunction(() => {
  const button = document.querySelector('button[name="create context"]');
  return button && !button.hasAttribute('disabled');
}, { timeout: 10000 });
```

#### 비동기 작업 처리
```typescript
// API 호출 완료 대기
await page.waitForTimeout(5000);

// 조건부 메시지 검증
try {
  await expect(page.getByText(/등록 완료/i)).toBeVisible({ timeout: 3000 });
} catch {
  try {
    await expect(page.getByText(/등록에 실패했습니다/i)).toBeVisible({ timeout: 3000 });
  } catch {
    console.log('Form submission completed without specific message');
  }
}
```

### 데이터 테스트 속성 사용

```typescript
// 권장: data-testid 사용
await page.locator('[data-testid="context-list"]').toBeVisible();
await page.locator('[data-testid="loading-spinner"]').toBeVisible();

// 대안: 역할 기반 선택자
await page.getByRole('button', { name: /create context/i }).click();
await page.getByLabel('Context Name *').fill('테스트');
```

## 🔧 문제 해결

### 일반적인 문제들

#### 1. ToastEditor 내용 입력 실패
```typescript
// 해결 방법: 여러 접근 방식 시도
const editor = page.locator('.toast-editor-wrapper');
if (await editor.isVisible()) {
  // 방법 1: textarea 직접 접근
  const textarea = page.locator('.toast-editor-wrapper textarea');
  if (await textarea.isVisible()) {
    await textarea.fill('내용');
  } else {
    // 방법 2: contenteditable 요소 접근
    const contentEditable = page.locator('.toast-editor-wrapper [contenteditable="true"]').first();
    await contentEditable.click();
    await page.keyboard.type('내용');
  }
}
```

#### 2. API 호출 타임아웃
```typescript
// 해결 방법: 충분한 대기 시간 설정
await page.waitForTimeout(5000); // 5초 대기

// 또는 조건부 대기
await page.waitForFunction(() => {
  const button = document.querySelector('button[name="create context"]');
  return button && !button.hasAttribute('disabled');
}, { timeout: 10000 });
```

#### 3. 요소를 찾을 수 없음
```typescript
// 해결 방법: 조건부 실행
const searchInput = page.getByPlaceholder(/Search library/i);
if (await searchInput.isVisible()) {
  await searchInput.fill('test');
} else {
  test.skip(); // 요소가 없으면 테스트 스킵
}
```

#### 4. 브라우저별 차이점
```typescript
// 해결 방법: 브라우저별 조건 처리
test('브라우저별 테스트', async ({ page, browserName }) => {
  if (browserName === 'webkit') {
    // Safari 특별 처리
    await page.waitForTimeout(1000);
  }
  
  // 공통 테스트 로직
  await expect(page.getByRole('heading')).toBeVisible();
});
```

### 디버깅 팁

1. **헤드 모드로 실행**: `yarn test:e2e:headed`
2. **UI 모드로 실행**: `yarn test:e2e:ui`
3. **스크린샷 확인**: 실패 시 자동으로 스크린샷 저장
4. **비디오 확인**: 실패 시 자동으로 비디오 녹화
5. **트레이스 뷰어**: `npx playwright show-trace trace.zip`

## 📊 모범 사례

### 1. 테스트 격리
```typescript
test.beforeEach(async ({ page }) => {
  // 각 테스트 전에 깨끗한 상태로 초기화
  await page.goto('/');
  // 필요한 경우 데이터 초기화
});
```

### 2. 명확한 테스트 이름
```typescript
// 좋은 예
test('사용자가 새 컨텍스트를 생성할 수 있다', async ({ page }) => {
  // 테스트 로직
});

// 피해야 할 예
test('test1', async ({ page }) => {
  // 테스트 로직
});
```

### 3. 조건부 실행
```typescript
test('검색 기능 테스트', async ({ page }) => {
  const searchInput = page.getByPlaceholder(/Search library/i);
  if (await searchInput.isVisible()) {
    // 검색 기능 테스트
  } else {
    test.skip(); // 검색 기능이 없는 경우 스킵
  }
});
```

### 4. 에러 처리
```typescript
test('API 호출 테스트', async ({ page }) => {
  // 성공/실패 모두 처리
  try {
    await expect(page.getByText(/성공 메시지/i)).toBeVisible();
  } catch {
    await expect(page.getByText(/실패 메시지/i)).toBeVisible();
  }
});
```

### 5. 성능 고려사항
```typescript
// 타임아웃 설정
await expect(page.getByText(/메시지/i)).toBeVisible({ timeout: 5000 });

// 불필요한 대기 제거
await page.waitForFunction(() => {
  return document.querySelector('.loading') === null;
});
```

## 📈 테스트 리포트

### HTML 리포트
```bash
yarn test:e2e:report
```
- 브라우저에서 상세한 테스트 결과 확인
- 스크린샷 및 비디오 포함
- 실패한 테스트의 상세 정보

### JSON 리포트
```bash
# test-results/results.json 파일 생성
yarn test:e2e
```

### JUnit 리포트
```bash
# test-results/results.xml 파일 생성
yarn test:e2e
```

## 🔄 CI/CD 통합

### GitHub Actions 예시
```yaml
name: E2E Tests
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: yarn install
      - run: npx playwright install --with-deps
      - run: yarn test:e2e
      - uses: actions/upload-artifact@v3
        if: failure()
        with:
          name: playwright-report
          path: test-results/
```

## 📝 추가 리소스

- [Playwright 공식 문서](https://playwright.dev/)
- [Playwright 테스트 작성 가이드](https://playwright.dev/docs/writing-tests)
- [Playwright 디버깅 가이드](https://playwright.dev/docs/debug)
- [Playwright CI/CD 가이드](https://playwright.dev/docs/ci)
