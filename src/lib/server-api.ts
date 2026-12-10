import { cookies } from 'next/headers';
import type { OrderSummaryDto } from '@/features/orders/types/order.types';
import type {
  ProductDto,
  ProductTypesDto,
} from '@/features/products/types/product.types';
import type { PaginatedResponse } from '@/types/common.types';
import { DEFAULT_PAGE_SIZE } from '@/lib/helpers/pagination';

const SSR_FETCH_TIMEOUT_MS = 2500;

function getServerApiBaseUrl(): string {
  const base =
    process.env.INTERNAL_API_URL ??
    process.env.NEXT_PUBLIC_API_URL ??
    'http://localhost:4000';
  return `${base.replace(/\/+$/, '')}/api`;
}

async function buildServerAuthHeaders(): Promise<Record<string, string>> {
  const cookieStore = await cookies();
  const allCookies = cookieStore.getAll();
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };

  if (allCookies.length > 0) {
    headers.cookie = allCookies.map((c) => `${c.name}=${c.value}`).join('; ');
  }

  const accessTokenCookie = cookieStore.get('access_token')?.value;
  if (accessTokenCookie) {
    headers.authorization = `Bearer ${accessTokenCookie}`;
  }

  return headers;
}

function parseTotalCount(response: Response, fallbackLength: number): number {
  const rawTotal = response.headers.get('X-Total-Count');
  const parsed = rawTotal ? Number.parseInt(rawTotal, 10) : Number.NaN;
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallbackLength;
}

/**
 * Fetches initial paginated orders on the server during SSR.
 * Intentionally does NOT call /api/auth/refresh because refresh tokens rotate
 * on use and Server Components cannot forward Set-Cookie headers to the browser.
 * Returns undefined gracefully if unauthenticated (401) or backend is unreachable.
 */
export async function fetchInitialOrdersSSR(
  page = 1,
  limit = DEFAULT_PAGE_SIZE,
): Promise<PaginatedResponse<OrderSummaryDto> | undefined> {
  try {
    const headers = await buildServerAuthHeaders();
    const url = `${getServerApiBaseUrl()}/orders?page=${page}&limit=${limit}`;
    const response = await fetch(url, {
      headers,
      cache: 'no-store',
      signal: AbortSignal.timeout(SSR_FETCH_TIMEOUT_MS),
    });

    if (!response.ok) {
      return undefined;
    }

    const items = (await response.json()) as OrderSummaryDto[];
    if (!Array.isArray(items)) {
      return undefined;
    }

    return {
      items,
      total: parseTotalCount(response, items.length),
    };
  } catch {
    return undefined;
  }
}

export async function fetchInitialProductsSSR(
  page = 1,
  limit = DEFAULT_PAGE_SIZE,
): Promise<{
  products?: PaginatedResponse<ProductDto>;
  types?: ProductTypesDto;
}> {
  try {
    const headers = await buildServerAuthHeaders();
    const baseUrl = getServerApiBaseUrl();

    const [productsRes, typesRes] = await Promise.all([
      fetch(`${baseUrl}/products?page=${page}&limit=${limit}`, {
        headers,
        cache: 'no-store',
        signal: AbortSignal.timeout(SSR_FETCH_TIMEOUT_MS),
      }),
      fetch(`${baseUrl}/products/types`, {
        headers,
        cache: 'no-store',
        signal: AbortSignal.timeout(SSR_FETCH_TIMEOUT_MS),
      }),
    ]);

    let products: PaginatedResponse<ProductDto> | undefined;
    if (productsRes.ok) {
      const items = (await productsRes.json()) as ProductDto[];
      if (Array.isArray(items)) {
        products = {
          items,
          total: parseTotalCount(productsRes, items.length),
        };
      }
    }

    let types: ProductTypesDto | undefined;
    if (typesRes.ok) {
      types = (await typesRes.json()) as ProductTypesDto;
    }

    return { products, types };
  } catch {
    return {};
  }
}
