import { beforeEach, describe, expect, it } from 'vitest';
import {
  getStoredLocale,
  getStoredProductTypeFilter,
  getStoredSearchQuery,
  getStoredSelectedOrderId,
  setStoredLocale,
  setStoredProductTypeFilter,
  setStoredSearchQuery,
  setStoredSelectedOrderId,
} from './storage';

describe('Web Storage helpers', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it('persists and restores locale and productTypeFilter in localStorage', () => {
    expect(getStoredLocale()).toBeNull();
    expect(getStoredProductTypeFilter()).toBe('');

    setStoredLocale('en');
    setStoredProductTypeFilter('Monitors');

    expect(window.localStorage.getItem('dzen_locale')).toBe('en');
    expect(getStoredLocale()).toBe('en');
    expect(getStoredProductTypeFilter()).toBe('Monitors');

    setStoredProductTypeFilter('');
    expect(window.localStorage.getItem('dzen_product_type_filter')).toBeNull();
  });

  it('ignores invalid stored locale values safely', () => {
    window.localStorage.setItem('dzen_locale', 'fr');
    expect(getStoredLocale()).toBeNull();
  });

  it('persists and validates selectedOrderId and searchQuery in sessionStorage', () => {
    expect(getStoredSelectedOrderId()).toBeNull();
    expect(getStoredSearchQuery()).toBe('');

    setStoredSelectedOrderId(42);
    setStoredSearchQuery('Gigabyte');

    expect(window.sessionStorage.getItem('dzen_selected_order_id')).toBe('42');
    expect(getStoredSelectedOrderId()).toBe(42);
    expect(getStoredSearchQuery()).toBe('Gigabyte');

    window.sessionStorage.setItem('dzen_selected_order_id', 'not-a-number');
    expect(getStoredSelectedOrderId()).toBeNull();

    setStoredSelectedOrderId(null);
    setStoredSearchQuery('');
    expect(window.sessionStorage.getItem('dzen_selected_order_id')).toBeNull();
    expect(window.sessionStorage.getItem('dzen_search_query')).toBeNull();
  });
});
