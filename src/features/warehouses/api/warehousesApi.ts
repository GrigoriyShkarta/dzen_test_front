import { baseApi } from '@/store/api';
import type { WarehouseDto } from '../types/warehouse.types';

export const warehousesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getWarehouses: builder.query<WarehouseDto[], void>({
      query: () => '/warehouses',
      providesTags: [{ type: 'Warehouses', id: 'LIST' }],
    }),
  }),
});

export const { useGetWarehousesQuery } = warehousesApi;
