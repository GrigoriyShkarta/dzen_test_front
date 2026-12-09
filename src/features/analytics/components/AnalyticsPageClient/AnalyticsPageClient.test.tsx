import { Provider } from 'react-redux';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AnalyticsSummaryDto } from '@/features/analytics/types/analytics.types';
import { makeStore } from '@/store';
import { AnalyticsPageClient } from './AnalyticsPageClient';

const mockRefetch = vi.fn();

let analyticsQueryState: {
  data: AnalyticsSummaryDto | undefined;
  isLoading: boolean;
  isError: boolean;
  refetch: typeof mockRefetch;
};

vi.mock('@/features/analytics/api/analyticsApi', () => ({
  useGetAnalyticsSummaryQuery: () => analyticsQueryState,
}));

vi.mock('recharts', () => ({
  ResponsiveContainer: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="recharts-responsive">{children}</div>
  ),
  AreaChart: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="recharts-area-chart">{children}</div>
  ),
  Area: () => null,
  BarChart: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="recharts-bar-chart">{children}</div>
  ),
  Bar: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  PieChart: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="recharts-pie-chart">{children}</div>
  ),
  Pie: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  Cell: () => null,
  CartesianGrid: () => null,
  XAxis: () => null,
  YAxis: () => null,
  Tooltip: () => null,
  Legend: () => null,
}));

const sampleSummary: AnalyticsSummaryDto = {
  ordersCount: 4,
  productsCount: 8,
  totals: {
    usd: 5800.85,
    uah: 273850.75,
  },
  ordersByMonth: [
    {
      month: '2017-04',
      ordersCount: 1,
      productsCount: 2,
      usd: 2500,
      uah: 250000.5,
    },
    {
      month: '2017-09',
      ordersCount: 3,
      productsCount: 6,
      usd: 3300.85,
      uah: 23850.25,
    },
  ],
  productsByType: [
    { type: 'Monitors', count: 3, usd: 1750, uah: 141700.25 },
    { type: 'Keyboards', count: 2, usd: 350, uah: 9100 },
  ],
  condition: {
    newCount: 5,
    usedCount: 3,
  },
  warranty: {
    activeCount: 2,
    expiredCount: 6,
  },
};

describe('AnalyticsPageClient', () => {
  beforeEach(() => {
    mockRefetch.mockReset();
    analyticsQueryState = {
      data: sampleSummary,
      isLoading: false,
      isError: false,
      refetch: mockRefetch,
    };
  });

  it('renders loading, error with retry, and empty states', async () => {
    const user = userEvent.setup();
    const store = makeStore();

    analyticsQueryState = {
      data: undefined,
      isLoading: true,
      isError: false,
      refetch: mockRefetch,
    };
    const { rerender } = render(
      <Provider store={store}>
        <AnalyticsPageClient />
      </Provider>,
    );
    expect(screen.getByText('Загрузка аналитики...')).toBeInTheDocument();

    analyticsQueryState = {
      data: undefined,
      isLoading: false,
      isError: true,
      refetch: mockRefetch,
    };
    rerender(
      <Provider store={store}>
        <AnalyticsPageClient />
      </Provider>,
    );
    expect(
      screen.getByText('Не удалось загрузить аналитику'),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Повторить' }));
    expect(mockRefetch).toHaveBeenCalledTimes(1);

    analyticsQueryState = {
      data: {
        ordersCount: 0,
        productsCount: 0,
        totals: { usd: 0, uah: 0 },
        ordersByMonth: [],
        productsByType: [],
        condition: { newCount: 0, usedCount: 0 },
        warranty: { activeCount: 0, expiredCount: 0 },
      },
      isLoading: false,
      isError: false,
      refetch: mockRefetch,
    };
    rerender(
      <Provider store={store}>
        <AnalyticsPageClient />
      </Provider>,
    );
    expect(screen.getByText('Нет данных для графиков')).toBeInTheDocument();
  });

  it('renders combined USD — UAH KPI card and toggles timeline currency between USD and UAH', async () => {
    const user = userEvent.setup();
    const store = makeStore();

    render(
      <Provider store={store}>
        <AnalyticsPageClient />
      </Provider>,
    );

    expect(screen.getByText('Всего приходов')).toBeInTheDocument();
    expect(screen.getByText('Общая сумма')).toBeInTheDocument();
    expect(
      screen.getByText(/5[\s\u00a0]800\.85\s*\$\s*—\s*273[\s\u00a0]850\.75\s*UAH/),
    ).toBeInTheDocument();
    expect(screen.getByText('4')).toBeInTheDocument();
    expect(screen.getByText('8')).toBeInTheDocument();

    expect(
      await screen.findByText('Динамика приходов по месяцам'),
    ).toBeInTheDocument();
    expect(
      await screen.findByText('Распределение продуктов по типам'),
    ).toBeInTheDocument();
    expect(
      await screen.findByText('Состояние и гарантия продуктов'),
    ).toBeInTheDocument();

    const usdBtn = screen.getByRole('button', { name: 'USD' });
    const uahBtn = screen.getByRole('button', { name: 'UAH' });
    expect(usdBtn).toHaveAttribute('aria-pressed', 'true');
    expect(uahBtn).toHaveAttribute('aria-pressed', 'false');

    await user.click(uahBtn);
    expect(uahBtn).toHaveAttribute('aria-pressed', 'true');
    expect(usdBtn).toHaveAttribute('aria-pressed', 'false');
  });
});
