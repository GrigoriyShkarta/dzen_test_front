import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetExchangeRateCache } from '@/lib/exchange-rate';
import { I18nProvider } from '@/lib/i18n';
import { CreateProductModal } from './CreateProductModal';

vi.mock('@/features/products/api/productsApi', () => ({
  useCreateProductMutation: () => [vi.fn(), { isLoading: false }],
}));

describe('CreateProductModal currency auto-conversion', () => {
  beforeEach(() => {
    resetExchangeRateCache();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('fetches NBU USD rate and auto-populates UAH from USD and USD from UAH', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => [{ cc: 'USD', rate: 42 }],
    } as Response);

    render(
      <I18nProvider>
        <CreateProductModal isOpen orderId={1} onClose={vi.fn()} />
      </I18nProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('exchange-rate-hint')).toHaveTextContent(
        '42.00 UAH',
      );
    });

    const usdInput = screen.getByLabelText('Цена (USD) *') as HTMLInputElement;
    const uahInput = screen.getByLabelText('Цена (UAH) *') as HTMLInputElement;

    await user.type(usdInput, '100');
    expect(usdInput.value).toBe('100');
    expect(uahInput.value).toBe('4200');

    await user.clear(uahInput);
    expect(usdInput.value).toBe('');

    await user.type(uahInput, '2100');
    expect(uahInput.value).toBe('2100');
    expect(usdInput.value).toBe('50');
  });

  it('falls back to 41.50 UAH when NBU API is unreachable', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Network down'));

    render(
      <I18nProvider>
        <CreateProductModal isOpen orderId={1} onClose={vi.fn()} />
      </I18nProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('exchange-rate-hint')).toHaveTextContent(
        '41.50 UAH',
      );
    });

    const usdInput = screen.getByLabelText('Цена (USD) *') as HTMLInputElement;
    const uahInput = screen.getByLabelText('Цена (UAH) *') as HTMLInputElement;

    await user.type(usdInput, '10');
    expect(uahInput.value).toBe('415');
  });
});
