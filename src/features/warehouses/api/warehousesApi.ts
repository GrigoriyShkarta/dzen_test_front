import { buildGraphQLRequest, type GraphQLResponse } from '@/lib/api/graphql';
import { baseApi } from '@/store/api';
import type { WarehouseDto } from '../types/warehouse.types';

const GET_WAREHOUSES_QUERY = `
  query GetWarehouses {
    warehouses {
      id
      name
      city
      address
      latitude
      longitude
      ordersCount
      productsCount
      totals {
        usd
        uah
      }
    }
  }
`;

export const warehousesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getWarehouses: builder.query<WarehouseDto[], void>({
      query: () => buildGraphQLRequest('GetWarehouses', GET_WAREHOUSES_QUERY),
      transformResponse: (
        response: GraphQLResponse<{ warehouses: WarehouseDto[] }>,
      ) => response.data?.warehouses ?? [],
      providesTags: [{ type: 'Warehouses', id: 'LIST' }],
    }),
  }),
});

export const { useGetWarehousesQuery } = warehousesApi;
