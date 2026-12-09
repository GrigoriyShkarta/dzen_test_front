import { Provider } from 'react-redux';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeStore } from '@/store';
import { OrdersPageClient } from './OrdersPageClient';

const mockDeleteOrder = vi.fn();
const mockDeleteProduct = vi.fn();
const mockRefetchOrders = vi.fn();

const mockOrders = [
  {
    id: 1,
    title: 'Поставка мониторов №1',
    description: 'Партия мониторов',
    date: '2017-04-06T12:09:33.000Z',
    productsCount: 2,
    totals: [
      { value: 2500, symbol: 'USD', isDefault: false },
      { value: 250000.5, symbol: 'UAH', isDefault: true },
    ],
  },
  {
    id: 2,
    title: 'Поставка клавиатур №2',
    description: null,
    date: '2017-09-06T12:09:33.000Z',
    productsCount: 1,
    totals: [
      { value: 100, symbol: 'USD', isDefault: false },
      { value: 2600, symbol: 'UAH', isDefault: true },
    ],
  },
];

const mockOrderDetail = {
  ...mockOrders[0],
  products: [
    {
      id: 10,
      serialNumber: '12.3456789',
      isNew: true,
      photo: null,
      title: 'Gigabyte Technology X58-USB3',
      type: 'Motherboards',
      specification: 'Socket 1366',
      guarantee: {
        start: '2017-04-06T00:00:00.000Z',
        end: '2025-08-06T00:00:00.000Z',
      },
      price: [
        { value: 2500, symbol: 'USD', isDefault: false },
        { value: 250000.5, symbol: 'UAH', isDefault: true },
      ],
      orderId: 1,
      orderTitle: 'Поставка мониторов №1',
      date: '2017-09-06T12:09:33.000Z',
    },
  ],
};

let ordersQueryState: {
  data: typeof mockOrders | undefined;
  isLoading: boolean;
  isError: boolean;
  refetch: typeof mockRefetchOrders;
};

let isDeletingOrderState = false;

vi.mock('@/features/orders/api/ordersApi', () => ({
  useGetOrdersQuery: (params?: { page?: number; limit?: number }) => {
    if (!ordersQueryState.data) return ordersQueryState;
    const page = params?.page ?? 1;
    const limit = params?.limit ?? 10;
    const start = (page - 1) * limit;
    return {
      ...ordersQueryState,
      data: {
        items: ordersQueryState.data.slice(start, start + limit),
        total: ordersQueryState.data.length,
      },
    };
  },
  useGetOrderByIdQuery: (id: number) => ({
    data: id === 1 ? mockOrderDetail : undefined,
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useCreateOrderMutation: () => [vi.fn(), { isLoading: false }],
  useDeleteOrderMutation: () => [
    mockDeleteOrder,
    { isLoading: isDeletingOrderState },
  ],
}));

vi.mock('@/features/products/api/productsApi', () => ({
  useCreateProductMutation: () => [vi.fn(), { isLoading: false }],
  useDeleteProductMutation: () => [mockDeleteProduct, { isLoading: false }],
}));

function renderOrdersPage() {
  const store = makeStore();
  return {
    store,
    ...render(
      <Provider store={store}>
        <OrdersPageClient />
      </Provider>,
    ),
  };
}

describe('OrdersPageClient', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    isDeletingOrderState = false;
    ordersQueryState = {
      data: mockOrders,
      isLoading: false,
      isError: false,
      refetch: mockRefetchOrders,
    };
  });

  it('renders loading and empty states explicitly', () => {
    ordersQueryState = {
      data: undefined,
      isLoading: true,
      isError: false,
      refetch: mockRefetchOrders,
    };
    const { rerender } = renderOrdersPage();
    expect(screen.getByText('Загрузка приходов...')).toBeInTheDocument();

    ordersQueryState = {
      data: [],
      isLoading: false,
      isError: false,
      refetch: mockRefetchOrders,
    };
    const store = makeStore();
    rerender(
      <Provider store={store}>
        <OrdersPageClient />
      </Provider>,
    );
    expect(screen.getByText('Приходы не найдены')).toBeInTheDocument();
  });

  it('renders orders with product counts, two date formats, and both currency totals', () => {
    renderOrdersPage();

    expect(screen.getByText('Приходы / 2')).toBeInTheDocument();
    const firstOrderRow = screen.getByTestId('order-row-1');
    expect(
      within(firstOrderRow).getByText('Поставка мониторов №1'),
    ).toBeInTheDocument();
    expect(within(firstOrderRow).getByText('2')).toBeInTheDocument();
    expect(within(firstOrderRow).getByText('Продукта')).toBeInTheDocument();
    expect(screen.getByText('04 / 06')).toBeInTheDocument();
    expect(screen.getByText('06 / Апр / 2017')).toBeInTheDocument();
    expect(screen.getByText('2 500 $')).toBeInTheDocument();
    expect(screen.getByText('250 000.50 UAH')).toBeInTheDocument();
  });

  it('selects an order to open details panel and closes it', async () => {
    const user = userEvent.setup();
    renderOrdersPage();

    await user.click(screen.getByText('Поставка мониторов №1'));
    expect(await screen.findByTestId('order-details-panel')).toBeInTheDocument();
    expect(
      await screen.findByText('Gigabyte Technology X58-USB3'),
    ).toBeInTheDocument();

    await user.click(screen.getByLabelText('Закрыть детали прихода'));
    expect(
      screen.queryByTestId('order-details-panel'),
    ).not.toBeInTheDocument();
  });

  it('handles delete cancellation without calling delete API', async () => {
    const user = userEvent.setup();
    renderOrdersPage();

    await user.click(
      screen.getByLabelText('Удалить приход Поставка мониторов №1'),
    );
    expect(
      await screen.findByText('Вы уверены, что хотите удалить этот приход?'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Gigabyte Technology X58-USB3'),
    ).toBeInTheDocument();
    expect(screen.getByText('SN-12.3456789')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Отменить' }));
    expect(mockDeleteOrder).not.toHaveBeenCalled();
    expect(
      screen.queryByText('Вы уверены, что хотите удалить этот приход?'),
    ).not.toBeInTheDocument();
  });

  it('deletes order on confirmation and clears selected order', async () => {
    const user = userEvent.setup();
    mockDeleteOrder.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue({ deleted: true, id: 1 }),
    });

    const { store } = renderOrdersPage();
    await user.click(screen.getByText('Поставка мониторов №1'));
    expect(store.getState().ui.selectedOrderId).toBe(1);

    await user.click(await screen.findByLabelText('Закрыть детали прихода'));
    await user.click(
      screen.getByLabelText('Удалить приход Поставка мониторов №1'),
    );
    await user.click(await screen.findByRole('button', { name: 'Удалить' }));

    await waitFor(() => {
      expect(mockDeleteOrder).toHaveBeenCalledWith(1);
    });
    expect(store.getState().ui.selectedOrderId).toBeNull();
  });

  it('preserves modal and shows error when delete fails', async () => {
    const user = userEvent.setup();
    mockDeleteOrder.mockReturnValue({
      unwrap: vi.fn().mockRejectedValue(new Error('Server error')),
    });

    renderOrdersPage();
    await user.click(
      screen.getByLabelText('Удалить приход Поставка мониторов №1'),
    );
    await user.click(await screen.findByRole('button', { name: 'Удалить' }));

    await waitFor(() => {
      expect(
        screen.getByText('Не удалось удалить приход. Попробуйте ещё раз.'),
      ).toBeInTheDocument();
    });
  });

  it('paginates orders by 10 items by default and supports switching page and limit', async () => {
    const user = userEvent.setup();
    ordersQueryState = {
      data: Array.from({ length: 12 }, (_, index) => ({
        ...mockOrders[0],
        id: index + 1,
        title: `Приход партия #${index + 1}`,
      })),
      isLoading: false,
      isError: false,
      refetch: mockRefetchOrders,
    };

    renderOrdersPage();

    expect(screen.getByText('Приходы / 12')).toBeInTheDocument();
    expect(screen.getByText('Приход партия #1')).toBeInTheDocument();
    expect(screen.getByText('Приход партия #10')).toBeInTheDocument();
    expect(screen.queryByText('Приход партия #11')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Страница 2' }));
    expect(screen.getByText('Приход партия #11')).toBeInTheDocument();
    expect(screen.getByText('Приход партия #12')).toBeInTheDocument();
    expect(screen.queryByText('Приход партия #1')).not.toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('На странице:'), '20');
    expect(screen.getByText('Приход партия #1')).toBeInTheDocument();
    expect(screen.getByText('Приход партия #12')).toBeInTheDocument();
  });

  it('scrolls to order details panel on mobile/tablet when selecting an order', async () => {
    const user = userEvent.setup();
    const scrollIntoViewMock = vi.fn();
    const originalScrollIntoView = HTMLElement.prototype.scrollIntoView;
    const originalMatchMedia = window.matchMedia;

    HTMLElement.prototype.scrollIntoView = scrollIntoViewMock;
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: vi.fn((query: string) => ({
        matches: query === '(max-width: 1199.98px)',
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });

    try {
      renderOrdersPage();
      await user.click(
        screen.getByRole('button', { name: 'Поставка мониторов №1' }),
      );

      await waitFor(() => {
        expect(scrollIntoViewMock).toHaveBeenCalledWith({
          behavior: 'smooth',
          block: 'start',
        });
      });

      await user.click(
        screen.getByRole('button', { name: 'Выбрать приход Поставка мониторов №1' }),
      );
      expect(scrollIntoViewMock).toHaveBeenCalledTimes(2);
    } finally {
      HTMLElement.prototype.scrollIntoView = originalScrollIntoView;
      Object.defineProperty(window, 'matchMedia', {
        writable: true,
        configurable: true,
        value: originalMatchMedia,
      });
    }
  });

  it('does not scroll to order details panel on desktop viewports', async () => {
    const user = userEvent.setup();
    const scrollIntoViewMock = vi.fn();
    const originalScrollIntoView = HTMLElement.prototype.scrollIntoView;
    const originalMatchMedia = window.matchMedia;

    HTMLElement.prototype.scrollIntoView = scrollIntoViewMock;
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: vi.fn((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });

    try {
      renderOrdersPage();
      await user.click(
        screen.getByRole('button', { name: 'Поставка мониторов №1' }),
      );

      await screen.findByTestId('order-details-panel');
      expect(scrollIntoViewMock).not.toHaveBeenCalled();
    } finally {
      HTMLElement.prototype.scrollIntoView = originalScrollIntoView;
      Object.defineProperty(window, 'matchMedia', {
        writable: true,
        configurable: true,
        value: originalMatchMedia,
      });
    }
  });
});
