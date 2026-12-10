import { Provider } from 'react-redux';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { WarehouseDto } from '@/features/warehouses/types/warehouse.types';
import { makeStore } from '@/store';
import { MapPageClient } from './MapPageClient';

const mockRefetch = vi.fn();
const mockFlyTo = vi.fn();
const mockFitBounds = vi.fn();
const mockRemove = vi.fn();

let warehousesQueryState: {
  data: WarehouseDto[] | undefined;
  isLoading: boolean;
  isError: boolean;
  refetch: typeof mockRefetch;
};

vi.mock('@/features/warehouses/api/warehousesApi', () => ({
  useGetWarehousesQuery: () => warehousesQueryState,
}));

vi.mock('leaflet', () => {
  const mockMarker = () => ({
    addTo: vi.fn().mockReturnThis(),
    bindPopup: vi.fn().mockReturnThis(),
    on: vi.fn().mockReturnThis(),
    openPopup: vi.fn().mockReturnThis(),
    remove: vi.fn(),
  });

  return {
    default: {
      map: vi.fn(() => ({
        flyTo: mockFlyTo,
        fitBounds: mockFitBounds,
        remove: mockRemove,
      })),
      tileLayer: vi.fn(() => ({
        addTo: vi.fn(),
      })),
      divIcon: vi.fn(() => ({})),
      marker: vi.fn(mockMarker),
      latLngBounds: vi.fn((coords: unknown) => coords),
    },
  };
});

const sampleWarehouses: WarehouseDto[] = [
  {
    id: 1,
    name: 'Киев — Центральный хаб',
    city: 'Киев',
    address: 'пр. Степана Бандеры, 21',
    latitude: 50.4501,
    longitude: 30.5234,
    ordersCount: 12,
    productsCount: 24,
    totals: { usd: 2500, uah: 103750.5 },
  },
  {
    id: 2,
    name: 'Львов — Западный склад',
    city: 'Львов',
    address: 'ул. Городоцкая, 174',
    latitude: 49.8397,
    longitude: 24.0297,
    ordersCount: 5,
    productsCount: 9,
    totals: { usd: 900, uah: 37350 },
  },
];

describe('MapPageClient', () => {
  beforeEach(() => {
    mockRefetch.mockReset();
    mockFlyTo.mockReset();
    mockFitBounds.mockReset();
    mockRemove.mockReset();
    warehousesQueryState = {
      data: sampleWarehouses,
      isLoading: false,
      isError: false,
      refetch: mockRefetch,
    };
  });

  it('renders loading, error with retry, and empty states', async () => {
    const user = userEvent.setup();
    const store = makeStore();

    warehousesQueryState = {
      data: undefined,
      isLoading: true,
      isError: false,
      refetch: mockRefetch,
    };
    const { rerender } = render(
      <Provider store={store}>
        <MapPageClient />
      </Provider>,
    );
    expect(screen.getByText('Загрузка карты складов...')).toBeInTheDocument();

    warehousesQueryState = {
      data: undefined,
      isLoading: false,
      isError: true,
      refetch: mockRefetch,
    };
    rerender(
      <Provider store={store}>
        <MapPageClient />
      </Provider>,
    );
    expect(screen.getByText('Не удалось загрузить склады')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Повторить' }));
    expect(mockRefetch).toHaveBeenCalledTimes(1);

    warehousesQueryState = {
      data: [],
      isLoading: false,
      isError: false,
      refetch: mockRefetch,
    };
    rerender(
      <Provider store={store}>
        <MapPageClient />
      </Provider>,
    );
    expect(screen.getByText('Склады не найдены')).toBeInTheDocument();
  });

  it('renders warehouse list and flies Leaflet map to selected warehouse', async () => {
    const user = userEvent.setup();
    const store = makeStore();

    render(
      <Provider store={store}>
        <MapPageClient />
      </Provider>,
    );

    expect(screen.getByText('Карта складов')).toBeInTheDocument();
    expect(screen.getByText('Киев — Центральный хаб')).toBeInTheDocument();
    expect(screen.getByText('Львов — Западный склад')).toBeInTheDocument();
    expect(
      await screen.findByRole('region', { name: 'Интерактивная карта складов' }),
    ).toBeInTheDocument();

    const lvivBtn = screen.getByRole('button', {
      name: /Львов — Западный склад/,
    });
    await user.click(lvivBtn);

    expect(lvivBtn).toHaveAttribute('aria-pressed', 'true');
    expect(mockFlyTo).toHaveBeenCalledWith([49.8397, 24.0297], 11, {
      duration: 0.6,
    });
  });
});
