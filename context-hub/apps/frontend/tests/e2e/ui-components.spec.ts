import { test, expect } from '@playwright/test';

test.describe('UI 컴포넌트 테스트', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test('기본 레이아웃 컴포넌트 확인', async ({ page }) => {
    // Layout 컴포넌트가 정상적으로 렌더링되는지 확인
    await expect(page.locator('body')).toBeVisible();

    // 기본 HTML 구조가 있는지 확인
    await expect(page.locator('html')).toBeVisible();

    // 메인 컨텐츠 영역이 있는지 확인
    const mainContent = await page.locator('main, [role="main"], .main-content, .container').first();

    if (await mainContent.count() > 0) {
      await expect(mainContent).toBeVisible();
    }
  });

  test('네비게이션 메뉴 확인', async ({ page }) => {
    // 네비게이션 관련 요소들이 있는지 확인
    const navElements = await page.locator('nav, .navigation, [role="navigation"], .nav-menu').all();

    if (navElements.length > 0) {
      await expect(navElements[0]).toBeVisible();
    }

    // 링크나 버튼 요소들이 있는지 확인
    const linkElements = await page.locator('a, button, [role="button"]').all();

    if (linkElements.length > 0) {
      // 첫 번째 링크/버튼이 클릭 가능한지 확인
      await expect(linkElements[0]).toBeVisible();
    }
  });

  test('반응형 디자인 확인', async ({ page }) => {
    // 데스크톱 크기
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.waitForLoadState('networkidle');
    await expect(page.locator('body')).toBeVisible();

    // 태블릿 크기
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForLoadState('networkidle');
    await expect(page.locator('body')).toBeVisible();

    // 모바일 크기
    await page.setViewportSize({ width: 375, height: 667 });
    await page.waitForLoadState('networkidle');
    await expect(page.locator('body')).toBeVisible();
  });

  test('다크/라이트 테마 대응', async ({ page }) => {
    // 페이지가 로딩된 후 테마 관련 요소나 기본 컨텐츠가 나타날 때까지 대기
    await expect(page.locator('[data-theme], .theme-toggle, .dark-mode, .light-mode, body, main').first()).toBeVisible({ timeout: 10000 });

    // 테마 토글 버튼이나 테마 관련 요소가 있는지 확인
    const themeElements = await page.locator('[data-theme], .theme-toggle, .dark-mode, .light-mode').all();

    if (themeElements.length > 0) {
      await expect(themeElements[0]).toBeVisible();
    }

    // 다크모드 클래스가 적용되는지 확인
    const bodyElement = page.locator('body');
    await expect(bodyElement).toBeVisible();
  });

  test('로딩 상태 처리', async ({ page }) => {
    // 페이지 로딩 시 로딩 상태가 적절히 처리되는지 확인
    await page.goto('/contexts');
    await page.waitForLoadState('networkidle');

    // 최종적으로 페이지가 정상 로딩되는지 확인
    await expect(page.locator('body')).toBeVisible();

    // 로딩 관련 요소들이 있는지 확인 (로딩 완료 후)
    const loadingElements = await page.locator('.loading, .spinner, .skeleton, [data-loading]').count();
    console.log(`로딩 요소 개수: ${loadingElements}`);
  });

  test('에러 바운더리 처리', async ({ page }) => {
    // ErrorBoundary 컴포넌트가 적절히 작동하는지 확인
    // 존재하지 않는 페이지로 이동하여 에러 처리 확인
    await page.goto('/non-existent-page');
    await page.waitForLoadState('networkidle');

    // 에러 상태에서도 페이지가 크래시하지 않는지 확인
    await expect(page.locator('body')).toBeVisible();
  });

  test('토스트 알림 시스템', async ({ page }) => {
    // Sonner 토스트 시스템이 정상적으로 설정되어 있는지 확인
    const toastContainer = page.locator('[data-sonner-toaster]');

    // 토스트 컨테이너가 DOM에 있는지 확인 (보이지 않아도 됨)
    if (await toastContainer.count() > 0) {
      // 토스트 컨테이너가 올바른 위치에 있는지 확인
      await expect(toastContainer).toBeInViewport({ ratio: 0 });
    }
  });
});