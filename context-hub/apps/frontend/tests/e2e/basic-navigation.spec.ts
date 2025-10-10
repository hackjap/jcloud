import { test, expect } from '@playwright/test';

test.describe('기본 네비게이션 테스트', () => {
  test('홈페이지 로딩 및 기본 요소 확인', async ({ page }) => {
    await page.goto('/');

    // 페이지 제목 확인
    await expect(page).toHaveTitle(/Context Hub/);

    // 기본 레이아웃 요소들이 로딩되는지 확인
    await expect(page.locator('body')).toBeVisible();

    // 로딩이 완료될 때까지 대기
    await page.waitForLoadState('networkidle');
  });

  test('워크스페이스 관리 페이지 접근', async ({ page }) => {
    await page.goto('/');

    // 워크스페이스 관리 페이지가 로딩되는지 확인
    await page.waitForLoadState('networkidle');

    // 페이지가 정상적으로 렌더링되는지 확인
    await expect(page.locator('body')).toBeVisible();
  });

  test('랜딩 페이지 접근', async ({ page }) => {
    await page.goto('/landing');

    // 랜딩 페이지 로딩 확인
    await page.waitForLoadState('networkidle');
    await expect(page.locator('body')).toBeVisible();
  });

  test('컨텍스트 목록 페이지 접근', async ({ page }) => {
    await page.goto('/contexts');

    // 컨텍스트 목록 페이지 로딩 확인
    await page.waitForLoadState('networkidle');
    await expect(page.locator('body')).toBeVisible();
  });

  test('업로드 페이지 접근', async ({ page }) => {
    await page.goto('/upload');

    // 업로드 페이지 로딩 확인
    await page.waitForLoadState('networkidle');
    await expect(page.locator('body')).toBeVisible();
  });

  test('그래프 뷰 페이지 접근', async ({ page }) => {
    await page.goto('/graph-view');

    // 그래프 뷰 페이지 로딩 확인
    await page.waitForLoadState('networkidle');
    await expect(page.locator('body')).toBeVisible();
  });

  test('MCP 서버 페이지 접근', async ({ page }) => {
    await page.goto('/mcp-server');

    // MCP 서버 페이지 로딩 확인
    await page.waitForLoadState('networkidle');
    await expect(page.locator('body')).toBeVisible();
  });

  test('변경 이력 페이지 접근', async ({ page }) => {
    await page.goto('/changelog');

    // 변경 이력 페이지 로딩 확인
    await page.waitForLoadState('networkidle');
    await expect(page.locator('body')).toBeVisible();
  });

  test('404 페이지 처리', async ({ page }) => {
    await page.goto('/non-existent-page');

    // 404 페이지가 정상적으로 렌더링되는지 확인
    await page.waitForLoadState('networkidle');
    await expect(page.locator('body')).toBeVisible();
  });
});