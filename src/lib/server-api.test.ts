import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  fetchInitialOrdersSSR,
  fetchInitialProductsSSR,
} from './server-api';

const mockGetAll = vi.fn();
const mockGet = vi.fn();

vi.mock('next/headers', () => ({
  cookies: vi.fn(async () => ({
    getAll: mockGetAll,
    get: mockGet,
  })),
}));

describe('server-api SSR helpers', () => {
  beforeEach(() => {
    mockGetAll.mockReturnValue([{ name: 'refresh_token', value: 'rt-123' }]);
    mockGet.mockReturnValue(undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('fetches initial orders with X-Total-Count header and forwards cookies', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify([{ id: 1, title: 'Order #1' }]), {
        status: 200,
        headers: { 'X-Total-Count': '42' },
      }),
    );

    const result = await fetchInitialOrdersSSR(1, 10);

    expect(result).toEqual({
      items: [{ id: 1, title: 'Order #1' }],
      total: 42,
    });
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining('/api/orders?page=1&limit=10'),
      expect.objectContaining({
        cache: 'no-store',
        headers: expect.objectContaining({
          cookie: 'refresh_token=rt-123',
        }),
      }),
    );
  });

  it('returns undefined gracefully on 401 Unauthorized without throwing', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(null, { status: 401 }),
    );

    const result = await fetchInitialOrdersSSR();
    expect(result).toBeUndefined();
  });

  it('fetches initial products and types in parallel during SSR', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(JSON.stringify([{ id: 10, title: 'Monitor' }]), {
          status: 200,
          headers: { 'X-Total-Count': '5' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ types: ['Monitors'], specifications: ['IPS'] }),
          { status: 200 },
        ),
      );

    const result = await fetchInitialProductsSSR(1, 10);

    expect(result.products).toEqual({
      items: [{ id: 10, title: 'Monitor' }],
      total: 5,
    });
    expect(result.types).toEqual({
      types: ['Monitors'],
      specifications: ['IPS'],
    });
  });

  it('returns empty object when backend is unreachable', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(
      new Error('ECONNREFUSED'),
    );

    const result = await fetchInitialProductsSSR();
    expect(result).toEqual({});
  });
});
