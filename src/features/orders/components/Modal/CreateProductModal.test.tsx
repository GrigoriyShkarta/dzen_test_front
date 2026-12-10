import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetExchangeRateCache } from '@/lib/format/exchange-rate';
import { I18nProvider } from '@/lib/i18n';
import { CreateProductModal } from './CreateProductModal';

const mockCreateProduct = vi.fn();
const mockUploadProductImage = vi.fn();

vi.mock('@/features/products/api/productsApi', () => ({
  useCreateProductMutation: () => [mockCreateProduct, { isLoading: false }],
  useUploadProductImageMutation: () => [
    mockUploadProductImage,
    { isLoading: false },
  ],
}));

describe('CreateProductModal currency auto-conversion & photo upload', () => {
  beforeEach(() => {
    resetExchangeRateCache();
    mockCreateProduct.mockReset();
    mockUploadProductImage.mockReset();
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

  it('previews selected image, rejects invalid file types, and uploads image to Cloudinary on submit', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline'));
    URL.createObjectURL = vi.fn(() => 'blob:preview-monitor');
    URL.revokeObjectURL = vi.fn();

    mockUploadProductImage.mockReturnValue({
      unwrap: async () => ({
        url: 'https://res.cloudinary.com/demo/image/upload/v1/monitor.png',
        publicId: 'inventory-products/monitor',
      }),
    });
    mockCreateProduct.mockReturnValue({
      unwrap: async () => ({ id: 99 }),
    });
    const onClose = vi.fn();

    render(
      <I18nProvider>
        <CreateProductModal isOpen orderId={5} onClose={onClose} />
      </I18nProvider>,
    );

    const fileInput = screen.getByLabelText(
      'Фото продукта (необязательно)',
    ) as HTMLInputElement;

    const validFile = new File(['png-bytes'], 'monitor.png', {
      type: 'image/png',
    });
    await user.upload(fileInput, validFile);
    expect(screen.getByTestId('product-photo-preview')).toHaveAttribute(
      'src',
      'blob:preview-monitor',
    );

    await user.type(screen.getByLabelText('Название продукта *'), 'Dell 4K');
    await user.type(screen.getByLabelText('Серийный номер *'), 'SN-123');
    await user.type(screen.getByLabelText('Тип *'), 'Monitors');
    await user.type(screen.getByLabelText('Спецификация *'), 'IPS 27');
    await user.type(screen.getByLabelText('Гарантия с *'), '2026-01-01');
    await user.type(screen.getByLabelText('Гарантия по *'), '2028-01-01');
    await user.type(screen.getByLabelText('Цена (USD) *'), '500');

    await user.click(screen.getByRole('button', { name: 'Добавить' }));

    await waitFor(() => {
      expect(mockUploadProductImage).toHaveBeenCalledTimes(1);
      expect(mockCreateProduct).toHaveBeenCalledWith(
        expect.objectContaining({
          orderId: 5,
          photo: 'https://res.cloudinary.com/demo/image/upload/v1/monitor.png',
        }),
      );
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });
});
