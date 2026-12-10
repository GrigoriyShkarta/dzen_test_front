import { markLocalInventoryMutation } from '@/lib/realtime/socket';
import { baseApi } from '@/store/api';
import type {
  CreateOrderPayload,
  DeleteResultDto,
  OrderDetailDto,
  OrdersQueryParams,
  OrderSummaryDto,
  PaginatedResponse,
} from '../types/order.types';

export const ordersApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getOrders: builder.query<
      PaginatedResponse<OrderSummaryDto>,
      OrdersQueryParams | void
    >({
      query: (params) => {
        const queryParams: Record<string, string> = {};
        if (params?.search?.trim()) queryParams.search = params.search.trim();
        if (params?.page !== undefined) queryParams.page = String(params.page);
        if (params?.limit !== undefined) {
          queryParams.limit = String(params.limit);
        }

        return {
          url: '/orders',
          params:
            Object.keys(queryParams).length > 0 ? queryParams : undefined,
        };
      },
      transformResponse: (
        items: OrderSummaryDto[],
        meta,
      ): PaginatedResponse<OrderSummaryDto> => {
        const rawTotal = meta?.response?.headers.get('X-Total-Count');
        const parsed = rawTotal ? Number.parseInt(rawTotal, 10) : Number.NaN;
        return {
          items,
          total: Number.isFinite(parsed) && parsed >= 0 ? parsed : items.length,
        };
      },
      providesTags: (result) =>
        result
          ? [
              ...result.items.map(({ id }) => ({
                type: 'Orders' as const,
                id,
              })),
              { type: 'Orders', id: 'LIST' },
            ]
          : [{ type: 'Orders', id: 'LIST' }],
    }),
    getOrderById: builder.query<OrderDetailDto, number>({
      query: (id) => `/orders/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'Order', id }],
    }),
    createOrder: builder.mutation<OrderSummaryDto, CreateOrderPayload>({
      query: (body) => ({
        url: '/orders',
        method: 'POST',
        body,
      }),
      async onQueryStarted(_arg, { queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          markLocalInventoryMutation('order', 'created', data.id);
        } catch {
          // Ignore failed mutation
        }
      },
      invalidatesTags: [
        { type: 'Orders', id: 'LIST' },
        { type: 'Warehouses', id: 'LIST' },
        { type: 'Analytics', id: 'SUMMARY' },
      ],
    }),
    deleteOrder: builder.mutation<DeleteResultDto, number>({
      query: (id) => ({
        url: `/orders/${id}`,
        method: 'DELETE',
      }),
      async onQueryStarted(id, { queryFulfilled }) {
        try {
          await queryFulfilled;
          markLocalInventoryMutation('order', 'deleted', id);
        } catch {
          // Ignore failed mutation
        }
      },
      invalidatesTags: [
        { type: 'Orders', id: 'LIST' },
        { type: 'Products', id: 'LIST' },
        { type: 'ProductTypes', id: 'LIST' },
        { type: 'Warehouses', id: 'LIST' },
        { type: 'Analytics', id: 'SUMMARY' },
      ],
    }),
  }),
});

export const {
  useGetOrdersQuery,
  useGetOrderByIdQuery,
  useCreateOrderMutation,
  useDeleteOrderMutation,
} = ordersApi;
