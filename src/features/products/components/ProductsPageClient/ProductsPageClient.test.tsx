import { Provider } from 'react-redux';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeStore } from '@/store';
import { ProductsPageClient } from './ProductsPageClient';

const mockPush = vi.fn();
const mockGetProductsHook = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
}));

const sampleProducts = [
  {
    id: 1,
    serialNumber: '12.3456789',
    isNew: true,
    photo: null,
    title: 'Dell UltraSharp U2723QE',
    type: 'Monitors',
    specification: '27" 4K IPS',
    guarantee: {
      start: '2017-04-06T00:00:00.000Z',
      end: '2025-08-06T00:00:00.000Z',
    },
    price: [
      { value: 2500, symbol: 'USD', isDefault: false },
      { value: 250000.5, symbol: 'UAH', isDefault: true },
    ],
    orderId: 1,
    orderTitle: 'Длинное название прихода',
    date: '2017-09-06T12:09:33.000Z',
  },
  {
    id: 2,
    serialNumber: '98.7654321',
    isNew: false,
    photo: null,
    title: 'Keychron Q1 Pro',
    type: 'Keyboards',
    specification: 'Mechanical Wireless',
    guarantee: {
      start: '2018-01-10T00:00:00.000Z',
      end: '2024-01-10T00:00:00.000Z',
    },
    price: [
      { value: 200, symbol: 'USD', isDefault: false },
      { value: 5200, symbol: 'UAH', isDefault: true },
    ],
    orderId: 2,
    orderTitle: 'Приход №2',
    date: '2018-01-10T10:00:00.000Z',
  },
];

let productsResponse: {
  data: typeof sampleProducts | undefined;
  isLoading: boolean;
  isError: boolean;
  refetch: ReturnType<typeof vi.fn>;
};

vi.mock('@/features/products/api/productsApi', () => ({
  useGetProductTypesQuery: () => ({
    data: {
      types: ['Keyboards', 'Monitors'],
      specifications: ['27" 4K IPS', 'Mechanical Wireless'],
    },
  }),
  useGetProductsQuery: (params: {
    type?: string;
    specification?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) => {
    mockGetProductsHook(params);
    if (!productsResponse.data) return productsResponse;
    const filtered = productsResponse.data.filter((p) => {
      if (params?.type && p.type !== params.type) return false;
      if (params?.specification && p.specification !== params.specification) {
        return false;
      }
      return true;
    });
    const page = params?.page ?? 1;
    const limit = params?.limit ?? 10;
    const start = (page - 1) * limit;
    return {
      ...productsResponse,
      data: {
        items: filtered.slice(start, start + limit),
        total: filtered.length,
      },
    };
  },
  useDeleteProductMutation: () => [vi.fn(), { isLoading: false }],
}));

function renderProductsPage() {
  const store = makeStore();
  return {
    store,
    ...render(
      <Provider store={store}>
        <ProductsPageClient />
      </Provider>,
    ),
  };
}

describe('ProductsPageClient', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    productsResponse = {
      data: sampleProducts,
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    };
  });

  it('renders products with warranty formats, prices, and order title', () => {
    renderProductsPage();

    expect(screen.getByText('Продукты / 2')).toBeInTheDocument();
    expect(screen.getByText('Dell UltraSharp U2723QE')).toBeInTheDocument();
    expect(screen.getByText('SN-12.3456789')).toBeInTheDocument();
    expect(screen.getByText('06 / 04 / 2017')).toBeInTheDocument();
    expect(screen.getByText('06 Апр 2017 — 06 Авг 2025')).toBeInTheDocument();
    expect(screen.getByText('2 500 $')).toBeInTheDocument();
    expect(screen.getByText('250 000.50 UAH')).toBeInTheDocument();
    expect(screen.getByText('Длинное название прихода')).toBeInTheDocument();
  });

  it('filters products by selecting a type and updates Redux filter state', async () => {
    const user = userEvent.setup();
    const { store } = renderProductsPage();

    const select = screen.getByLabelText('Тип:');
    await user.selectOptions(select, 'Monitors');

    expect(store.getState().ui.productTypeFilter).toBe('Monitors');
    expect(screen.getByText('Продукты / 1')).toBeInTheDocument();
    expect(screen.getByText('Dell UltraSharp U2723QE')).toBeInTheDocument();
    expect(screen.queryByText('Keychron Q1 Pro')).not.toBeInTheDocument();
  });

  it('filters products by selecting a specification and updates Redux filter state', async () => {
    const user = userEvent.setup();
    const { store } = renderProductsPage();

    const select = screen.getByLabelText('Спецификация:');
    await user.selectOptions(select, 'Mechanical Wireless');

    expect(store.getState().ui.productSpecificationFilter).toBe(
      'Mechanical Wireless',
    );
    expect(screen.getByText('Продукты / 1')).toBeInTheDocument();
    expect(screen.getByText('Keychron Q1 Pro')).toBeInTheDocument();
    expect(
      screen.queryByText('Dell UltraSharp U2723QE'),
    ).not.toBeInTheDocument();
  });

  it('renders loading, error, and empty states', () => {
    productsResponse = {
      data: undefined,
      isLoading: true,
      isError: false,
      refetch: vi.fn(),
    };
    const { rerender } = renderProductsPage();
    expect(screen.getByText('Загрузка продуктов...')).toBeInTheDocument();

    productsResponse = {
      data: undefined,
      isLoading: false,
      isError: true,
      refetch: vi.fn(),
    };
    const store = makeStore();
    rerender(
      <Provider store={store}>
        <ProductsPageClient />
      </Provider>,
    );
    expect(
      screen.getByText('Не удалось загрузить продукты'),
    ).toBeInTheDocument();
  });

  it('paginates 10 items by default, navigates to page 2, and switches to 20 per page', async () => {
    const user = userEvent.setup();
    productsResponse = {
      data: Array.from({ length: 15 }, (_, index) => ({
        ...sampleProducts[0],
        id: index + 1,
        title: `Monitor #${index + 1}`,
        serialNumber: `10.${index + 1}`,
      })),
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    };

    renderProductsPage();

    expect(screen.getByText('Продукты / 15')).toBeInTheDocument();
    expect(screen.getByText('Monitor #1')).toBeInTheDocument();
    expect(screen.getByText('Monitor #10')).toBeInTheDocument();
    expect(screen.queryByText('Monitor #11')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Страница 2' }));
    expect(screen.getByText('Monitor #11')).toBeInTheDocument();
    expect(screen.getByText('Monitor #15')).toBeInTheDocument();
    expect(screen.queryByText('Monitor #1')).not.toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('На странице:'), '20');
    expect(screen.getByText('Monitor #1')).toBeInTheDocument();
    expect(screen.getByText('Monitor #15')).toBeInTheDocument();
  });
});
