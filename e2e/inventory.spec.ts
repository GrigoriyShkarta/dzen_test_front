import { expect, type Page, test } from '@playwright/test';

const MOCK_USER = {
  id: 1,
  email: 'demo@inventory.local',
  name: 'Demo User',
  role: 'ADMIN',
};

const INITIAL_ORDERS = [
  {
    id: 101,
    title: 'Поставка мониторов Dell',
    description: 'Офисная партия Q4',
    date: '2026-12-01T10:00:00.000Z',
    warehouseId: 1,
    productsCount: 2,
    totals: { usd: 1250, uah: 51250 },
  },
  {
    id: 102,
    title: 'Партия ноутбуков Lenovo',
    description: 'Для отдела разработки',
    date: '2026-12-05T12:30:00.000Z',
    warehouseId: 1,
    productsCount: 1,
    totals: { usd: 1800, uah: 73800 },
  },
];

const INITIAL_PRODUCTS = [
  {
    id: 201,
    serialNumber: 'SN-DELL-001',
    isNew: true,
    photo: null,
    title: 'Dell UltraSharp U2723QE',
    type: 'Monitors',
    specification: '4K IPS USB-C',
    guaranteeStart: '2026-12-01T00:00:00.000Z',
    guaranteeEnd: '2029-12-01T00:00:00.000Z',
    date: '2026-12-01T10:00:00.000Z',
    orderId: 101,
    orderTitle: 'Поставка мониторов Dell',
    prices: [
      { value: 650, symbol: 'USD', isDefault: false },
      { value: 26650, symbol: 'UAH', isDefault: true },
    ],
  },
  {
    id: 202,
    serialNumber: 'SN-LENOVO-002',
    isNew: false,
    photo: null,
    title: 'Lenovo ThinkPad T14 Gen 5',
    type: 'Laptops',
    specification: '32GB RAM / 1TB SSD',
    guaranteeStart: '2026-12-05T00:00:00.000Z',
    guaranteeEnd: '2028-12-05T00:00:00.000Z',
    date: '2026-12-05T12:30:00.000Z',
    orderId: 102,
    orderTitle: 'Партия ноутбуков Lenovo',
    prices: [
      { value: 1800, symbol: 'USD', isDefault: false },
      { value: 73800, symbol: 'UAH', isDefault: true },
    ],
  },
];

async function mockInventoryBackend(
  page: Page,
  options: { startAuthenticated?: boolean } = {},
) {
  let isAuthenticated = options.startAuthenticated ?? true;
  let orders = [...INITIAL_ORDERS];
  const products = [...INITIAL_PRODUCTS];
  let deleteOrderRequests = 0;

  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const pathname = url.pathname;
    const method = request.method();

    if (pathname.endsWith('/api/auth/refresh') && method === 'POST') {
      if (!isAuthenticated) {
        await route.fulfill({
          status: 401,
          contentType: 'application/json',
          body: JSON.stringify({ message: 'Unauthorized' }),
        });
        return;
      }

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          accessToken: 'e2e-access-token',
          user: MOCK_USER,
        }),
      });
      return;
    }

    if (pathname.endsWith('/api/auth/login') && method === 'POST') {
      isAuthenticated = true;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          accessToken: 'e2e-access-token',
          user: MOCK_USER,
        }),
      });
      return;
    }

    if (pathname.endsWith('/api/orders') && method === 'GET') {
      await route.fulfill({
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Expose-Headers': 'X-Total-Count',
          'X-Total-Count': String(orders.length),
        },
        body: JSON.stringify(orders),
      });
      return;
    }

    const orderIdMatch = pathname.match(/\/api\/orders\/(\d+)$/);
    if (orderIdMatch && method === 'GET') {
      const id = Number(orderIdMatch[1]);
      const order = orders.find((item) => item.id === id);
      if (!order) {
        await route.fulfill({ status: 404, body: '{}' });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          ...order,
          products: products.filter((p) => p.orderId === id),
        }),
      });
      return;
    }

    if (orderIdMatch && method === 'DELETE') {
      const id = Number(orderIdMatch[1]);
      deleteOrderRequests += 1;
      orders = orders.filter((item) => item.id !== id);
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ deleted: true, id }),
      });
      return;
    }

    if (pathname.endsWith('/api/products/types') && method === 'GET') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          types: ['Monitors', 'Laptops'],
          specifications: ['4K IPS USB-C', '32GB RAM / 1TB SSD'],
        }),
      });
      return;
    }

    if (pathname.endsWith('/api/products') && method === 'GET') {
      const typeFilter = url.searchParams.get('type');
      const filtered = typeFilter
        ? products.filter((p) => p.type === typeFilter)
        : products;
      await route.fulfill({
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Expose-Headers': 'X-Total-Count',
          'X-Total-Count': String(filtered.length),
        },
        body: JSON.stringify(filtered),
      });
      return;
    }

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([]),
    });
  });

  return {
    getDeleteOrderRequests: () => deleteOrderRequests,
  };
}

test.describe('Inventory E2E Workflows', () => {
  test('redirects unauthenticated user to /login and signs in with demo credentials', async ({
    page,
  }) => {
    await mockInventoryBackend(page, { startAuthenticated: false });

    await page.goto('/orders');
    await expect(page).toHaveURL(/\/login$/);
    await expect(
      page.getByRole('heading', { name: 'Вход в Inventory' }),
    ).toBeVisible();

    await page.getByLabel(/Email/i).fill('demo@inventory.local');
    await page.getByLabel(/Пароль/i).fill('Demo1234!');
    await page.getByRole('button', { name: 'Войти', exact: true }).click();

    await expect(page).toHaveURL(/\/orders$/);
    await expect(page.getByText('Поставка мониторов Dell')).toBeVisible();
  });

  test('opens and closes order details panel and confirms/cancels order deletion', async ({
    page,
  }) => {
    const backend = await mockInventoryBackend(page);

    await page.goto('/orders');
    await expect(page.getByText('Поставка мониторов Dell')).toBeVisible();
    await expect(page.getByText('Партия ноутбуков Lenovo')).toBeVisible();

    // Open order details panel
    await page
      .getByRole('button', { name: /Открыть приход Поставка мониторов Dell/i })
      .click();
    await expect(
      page.getByRole('complementary', { name: 'Детали выбранного прихода' }),
    ).toBeVisible();
    await expect(page.getByText('Dell UltraSharp U2723QE')).toBeVisible();

    // Close details panel
    await page.getByRole('button', { name: 'Закрыть детали прихода' }).click();
    await expect(
      page.getByRole('complementary', { name: 'Детали выбранного прихода' }),
    ).toBeHidden();

    // Cancel deletion — must NOT send DELETE request
    await page
      .getByRole('button', { name: /Удалить приход Партия ноутбуков Lenovo/i })
      .click();
    await expect(
      page.getByText('Вы уверены, что хотите удалить этот приход?'),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Отменить' }).click();
    expect(backend.getDeleteOrderRequests()).toBe(0);
    await expect(page.getByText('Партия ноутбуков Lenovo')).toBeVisible();

    // Confirm deletion — sends DELETE and removes order
    await page
      .getByRole('button', { name: /Удалить приход Партия ноутбуков Lenovo/i })
      .click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Удалить', exact: true })
      .click();

    expect(backend.getDeleteOrderRequests()).toBe(1);
    await expect(page.getByText('Партия ноутбуков Lenovo')).toBeHidden();
  });

  test('navigates to /products, filters by product type, and switches interface language', async ({
    page,
  }) => {
    await mockInventoryBackend(page);

    await page.goto('/orders');
    await page.getByRole('link', { name: 'Продукты' }).click();
    await expect(page).toHaveURL(/\/products$/);

    await expect(page.getByText('Dell UltraSharp U2723QE')).toBeVisible();
    await expect(page.getByText('Lenovo ThinkPad T14 Gen 5')).toBeVisible();

    // Filter by type: Monitors
    await page.getByLabel('Тип:').click();
    await page.getByRole('option', { name: 'Monitors' }).click();

    await expect(page.getByText('Dell UltraSharp U2723QE')).toBeVisible();
    await expect(page.getByText('Lenovo ThinkPad T14 Gen 5')).toBeHidden();

    // Switch locale to EN via TopMenu
    await page.getByRole('button', { name: /EN/i }).click();
    await expect(page.getByRole('heading', { name: /Products/i })).toBeVisible();
  });
});
