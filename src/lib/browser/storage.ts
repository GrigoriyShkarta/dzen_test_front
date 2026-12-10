import {
  DEFAULT_PAGE_SIZE,
  type PageSizeOption,
  parsePageSize,
} from '@/lib/helpers/pagination';

export type StoredLocale = 'ru' | 'en';

const STORAGE_KEYS = {
  locale: 'dzen_locale',
  productTypeFilter: 'dzen_product_type_filter',
  productSpecificationFilter: 'dzen_product_spec_filter',
  selectedOrderId: 'dzen_selected_order_id',
  searchQuery: 'dzen_search_query',
  ordersPageSize: 'dzen_orders_page_size',
  productsPageSize: 'dzen_products_page_size',
} as const;

function getStorage(kind: 'local' | 'session'): Storage | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    return kind === 'local' ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

export function readLocalStorage(key: string): string | null {
  try {
    return getStorage('local')?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

export function writeLocalStorage(key: string, value: string | null): void {
  try {
    const storage = getStorage('local');
    if (!storage) return;
    if (value === null || value === '') {
      storage.removeItem(key);
    } else {
      storage.setItem(key, value);
    }
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function readSessionStorage(key: string): string | null {
  try {
    return getStorage('session')?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

export function writeSessionStorage(key: string, value: string | null): void {
  try {
    const storage = getStorage('session');
    if (!storage) return;
    if (value === null || value === '') {
      storage.removeItem(key);
    } else {
      storage.setItem(key, value);
    }
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function getStoredLocale(): StoredLocale | null {
  const raw = readLocalStorage(STORAGE_KEYS.locale);
  return raw === 'ru' || raw === 'en' ? raw : null;
}

export function setStoredLocale(locale: StoredLocale): void {
  writeLocalStorage(STORAGE_KEYS.locale, locale);
}

export function getStoredProductTypeFilter(): string {
  return readLocalStorage(STORAGE_KEYS.productTypeFilter) ?? '';
}

export function setStoredProductTypeFilter(type: string): void {
  writeLocalStorage(STORAGE_KEYS.productTypeFilter, type);
}

export function getStoredProductSpecificationFilter(): string {
  return readLocalStorage(STORAGE_KEYS.productSpecificationFilter) ?? '';
}

export function setStoredProductSpecificationFilter(specification: string): void {
  writeLocalStorage(STORAGE_KEYS.productSpecificationFilter, specification);
}

export function getStoredSelectedOrderId(): number | null {
  const raw = readSessionStorage(STORAGE_KEYS.selectedOrderId);
  if (!raw) return null;
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

export function setStoredSelectedOrderId(orderId: number | null): void {
  writeSessionStorage(
    STORAGE_KEYS.selectedOrderId,
    orderId !== null ? String(orderId) : null,
  );
}

export function getStoredSearchQuery(): string {
  return readSessionStorage(STORAGE_KEYS.searchQuery) ?? '';
}

export function setStoredSearchQuery(query: string): void {
  writeSessionStorage(STORAGE_KEYS.searchQuery, query);
}

export function getStoredOrdersPageSize(): PageSizeOption {
  const raw = readLocalStorage(STORAGE_KEYS.ordersPageSize);
  return raw ? parsePageSize(raw) : DEFAULT_PAGE_SIZE;
}

export function setStoredOrdersPageSize(size: PageSizeOption): void {
  writeLocalStorage(STORAGE_KEYS.ordersPageSize, String(size));
}

export function getStoredProductsPageSize(): PageSizeOption {
  const raw = readLocalStorage(STORAGE_KEYS.productsPageSize);
  return raw ? parsePageSize(raw) : DEFAULT_PAGE_SIZE;
}

export function setStoredProductsPageSize(size: PageSizeOption): void {
  writeLocalStorage(STORAGE_KEYS.productsPageSize, String(size));
}
