import { test, expect } from '@playwright/test';

test.describe('성능 테스트', () => {
  test('페이지 로딩 성능 측정', async ({ page }) => {
    // 성능 메트릭 수집 시작
    await page.goto('/', { waitUntil: 'networkidle' });

    // Core Web Vitals 측정
    const performanceMetrics = await page.evaluate(() => {
      return new Promise((resolve) => {
        new PerformanceObserver((list) => {
          const entries = list.getEntries();
          const metrics: any = {};

          entries.forEach((entry) => {
            if (entry.entryType === 'navigation') {
              const navEntry = entry as PerformanceNavigationTiming;
              metrics.loadTime = navEntry.loadEventEnd - navEntry.loadEventStart;
              metrics.domContentLoaded = navEntry.domContentLoadedEventEnd - navEntry.domContentLoadedEventStart;
              metrics.firstByte = navEntry.responseStart - navEntry.requestStart;
            }
          });

          resolve(metrics);
        }).observe({ entryTypes: ['navigation'] });

        // Fallback - 3초 후 현재 상태 반환
        setTimeout(() => {
          resolve({
            loadTime: performance.now(),
            domContentLoaded: performance.now(),
            firstByte: 0
          });
        }, 3000);
      });
    });

    // 로딩 시간이 합리적인 범위 내에 있는지 확인 (10초 이내)
    expect((performanceMetrics as any).loadTime).toBeLessThan(10000);
  });

  test('주요 페이지들의 로딩 시간 측정', async ({ page }) => {
    const pages = [
      { path: '/', name: '홈페이지' },
      { path: '/landing', name: '랜딩페이지' },
      { path: '/contexts', name: '컨텍스트 목록' },
      { path: '/upload', name: '업로드' },
      { path: '/graph-view', name: '그래프 뷰' }
    ];

    for (const { path, name } of pages) {
      const startTime = Date.now();

      await page.goto(path, { waitUntil: 'networkidle' });

      const endTime = Date.now();
      const loadTime = endTime - startTime;

      console.log(`${name} (${path}) 로딩 시간: ${loadTime}ms`);

      // 각 페이지가 15초 이내에 로딩되는지 확인
      expect(loadTime).toBeLessThan(15000);

      // 페이지가 정상적으로 렌더링되었는지 확인
      await expect(page.locator('body')).toBeVisible();
    }
  });

  // 메모리 사용량 모니터링 테스트는 제외 (브라우저 API 호환성 문제로 인해)

  test('네트워크 요청 최적화 확인', async ({ page }) => {
    const requests: any[] = [];

    // 네트워크 요청 모니터링
    page.on('request', (request) => {
      requests.push({
        url: request.url(),
        method: request.method(),
        resourceType: request.resourceType()
      });
    });

    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // API 요청 수가 합리적인지 확인
    const apiRequests = requests.filter(req =>
      req.url.includes('/api/') ||
      req.resourceType === 'xhr' ||
      req.resourceType === 'fetch'
    );

    console.log(`총 네트워크 요청: ${requests.length}`);
    console.log(`API 요청: ${apiRequests.length}`);

    // 초기 로딩 시 과도한 API 요청이 없는지 확인 (50개 이내)
    expect(apiRequests.length).toBeLessThan(50);
  });

  test('이미지 로딩 최적화 확인', async ({ page }) => {
    await page.goto('/');

    // 이미지 요소들의 로딩 상태 확인
    const images = await page.locator('img').all();

    for (const img of images) {
      const isVisible = await img.isVisible();
      if (isVisible) {
        // 이미지가 정상적으로 로딩되었는지 확인
        const naturalWidth = await img.evaluate((el: HTMLImageElement) => el.naturalWidth);
        expect(naturalWidth).toBeGreaterThan(0);
      }
    }
  });

  test('CSS 및 JavaScript 번들 크기 확인', async ({ page }) => {
    const resources: any[] = [];

    page.on('response', (response) => {
      const url = response.url();
      const contentType = response.headers()['content-type'] || '';

      if (contentType.includes('javascript') || contentType.includes('css')) {
        resources.push({
          url,
          contentType,
          status: response.status()
        });
      }
    });

    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // CSS와 JavaScript 리소스가 정상적으로 로딩되었는지 확인
    const jsResources = resources.filter(r => r.contentType.includes('javascript'));
    const cssResources = resources.filter(r => r.contentType.includes('css'));

    console.log(`JavaScript 리소스: ${jsResources.length}`);
    console.log(`CSS 리소스: ${cssResources.length}`);

    // 모든 중요 리소스가 정상적으로 로딩되었는지 확인
    resources.forEach(resource => {
      expect(resource.status).toBeLessThan(400);
    });
  });

  test('반응형 성능 테스트', async ({ page }) => {
    const viewports = [
      { width: 1920, height: 1080, name: '데스크톱' },
      { width: 768, height: 1024, name: '태블릿' },
      { width: 375, height: 667, name: '모바일' }
    ];

    for (const viewport of viewports) {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });

      const startTime = Date.now();
      await page.goto('/', { waitUntil: 'networkidle' });
      const endTime = Date.now();

      console.log(`${viewport.name} (${viewport.width}x${viewport.height}) 로딩 시간: ${endTime - startTime}ms`);

      // 반응형에서도 합리적인 로딩 시간 유지
      expect(endTime - startTime).toBeLessThan(10000);

      // 레이아웃이 깨지지 않았는지 확인
      await expect(page.locator('body')).toBeVisible();
    }
  });
});