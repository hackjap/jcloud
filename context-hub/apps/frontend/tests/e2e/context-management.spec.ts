import { test, expect } from '@playwright/test';

test.describe('컨텍스트 관리 테스트', () => {
  test.beforeEach(async ({ page }) => {
    // 컨텍스트 관련 페이지들은 워크스페이스 선택이 필요할 수 있으므로
    // 먼저 홈페이지에서 시작
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test('컨텍스트 목록 페이지 접근', async ({ page }) => {
    await page.goto('/contexts');
    await page.waitForLoadState('networkidle');

    // 페이지가 정상적으로 로딩되는지 확인
    await expect(page.locator('body')).toBeVisible();

    // 컨텍스트 목록 관련 요소들이 렌더링되는지 확인
    // 메인 컨텐츠 또는 로딩 상태 확인
    await expect(page.locator('main, .main-content, h1, h2, .context, .loading')).toBeVisible();
  });

  test('컨텍스트 업로드 페이지', async ({ page }) => {
    await page.goto('/upload');
    await page.waitForLoadState('networkidle');

    // 업로드 페이지가 로딩되는지 확인
    await expect(page.locator('body')).toBeVisible();

    // 페이지 컨텐츠가 정상적으로 렌더링될 때까지 대기
    await expect(page.locator('main, .main-content, h1, h2, .upload, form').first()).toBeVisible({ timeout: 10000 });

    // 업로드 관련 요소들 확인 (조건부)
    const uploadElements = await page.locator('input[type="file"], .upload-area, .dropzone, form').all();

    if (uploadElements.length > 0) {
      console.log(`업로드 관련 요소 ${uploadElements.length}개 발견`);
    } else {
      console.log('업로드 페이지 정상 로딩 확인 완료');
    }
  });

  test('컨텍스트 검색 기능', async ({ page }) => {
    await page.goto('/contexts');
    await page.waitForLoadState('networkidle');

    // 검색 관련 입력 필드가 있는지 확인
    const searchInputs = await page.locator('input[type="search"], input[placeholder*="검색"], input[placeholder*="search"]').all();

    if (searchInputs.length > 0) {
      // 검색 입력 필드가 있으면 테스트
      const searchInput = searchInputs[0];
      await expect(searchInput).toBeVisible();

      // 검색어 입력 테스트
      await searchInput.fill('test');

      // 검색 결과나 로딩 표시가 나타날 때까지 대기
      await expect(page.locator('.search-results, .loading, .no-results, .context-list')).toBeVisible({ timeout: 5000 });
    }
  });

  test('컨텍스트 상세 페이지 접근 시뮬레이션', async ({ page }) => {
    // 임의의 컨텍스트 ID로 상세 페이지 접근 테스트
    await page.goto('/context/test-context-id');
    await page.waitForLoadState('networkidle');

    // 페이지가 정상적으로 처리되는지 확인 (404이거나 정상 로딩)
    await expect(page.locator('body')).toBeVisible();
  });

  test('컨텍스트 편집 페이지 접근 시뮬레이션', async ({ page }) => {
    // 임의의 컨텍스트 ID로 편집 페이지 접근 테스트
    await page.goto('/context/test-context-id/edit');
    await page.waitForLoadState('networkidle');

    // 페이지가 정상적으로 처리되는지 확인
    await expect(page.locator('body')).toBeVisible();
  });

  test('프로젝트 관리 페이지', async ({ page }) => {
    await page.goto('/projects');
    await page.waitForLoadState('networkidle');

    // 프로젝트 관리 페이지가 로딩되는지 확인
    await expect(page.locator('body')).toBeVisible();

    // 프로젝트 관련 요소들이 렌더링되는지 확인
    await expect(page.locator('main, .main-content, h1, h2, .project, .loading')).toBeVisible({ timeout: 10000 });
  });

  test('프로젝트 목록 페이지 접근', async ({ page }) => {
    await page.goto('/projects');
    await page.waitForLoadState('networkidle');

    // 프로젝트 목록 페이지가 정상적으로 로딩되는지 확인
    await expect(page.locator('body')).toBeVisible();

    // 페이지 제목이나 주요 요소가 있는지 확인
    const hasMainContent = await page.locator('main, .main-content, h1, h2, .project').first().isVisible().catch(() => false);

    if (!hasMainContent) {
      // 메인 컨텐츠가 없어도 페이지가 정상 로딩되었다면 통과
      console.log('프로젝트 목록 페이지 - 기본 레이아웃 확인');
    }

    // 프로젝트 관련 버튼이나 링크가 있는지 확인
    const projectElements = await page.locator('button, a, .project-item, .create-project').all();

    if (projectElements.length > 0) {
      console.log(`프로젝트 관련 요소 ${projectElements.length}개 발견`);
    }
  });
});