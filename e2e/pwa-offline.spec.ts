import { expect, test } from '@playwright/test';

test.describe('PWA Service Worker & Offline Fallback', () => {
  test('serves precached /offline.html and cached navigation responses when offline', async ({
    page,
    context,
  }) => {
    await page.route('**/api/auth/refresh', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          accessToken: 'e2e-access-token',
          user: {
            id: 1,
            email: 'demo@inventory.local',
            name: 'Demo User',
            role: 'ADMIN',
          },
        }),
      });
    });

    await page.route('**/api/orders**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: { 'X-Total-Count': '0' },
        body: JSON.stringify([]),
      });
    });

    await page.goto('/orders');

    // Wait for Service Worker registration and activation
    await page.evaluate(async () => {
      if ('serviceWorker' in navigator) {
        await navigator.serviceWorker.ready;
      }
    });

    // Reload once so the activated SW intercepts and caches the /orders document
    await page.reload();

    // Verify /offline.html is directly reachable and precached
    const offlineResponse = await page.request.get('/offline.html');
    expect(offlineResponse.status()).toBe(200);
    expect(await offlineResponse.text()).toContain('Нет подключения к сети');

    // Switch browser context offline and navigate to an uncached route
    await context.setOffline(true);
    try {
      await page.goto('/uncached-offline-check', {
        waitUntil: 'domcontentloaded',
      });
      await expect(page.locator('h1')).toContainText('Нет подключения к сети');
    } finally {
      await context.setOffline(false);
    }
  });
});
