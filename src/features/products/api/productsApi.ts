import type {
  DeleteResultDto,
  PaginatedResponse,
} from '@/types/common.types';
import { markLocalInventoryMutation } from '@/lib/realtime/socket';
import { baseApi } from '@/store/api';
import type {
  CreateProductPayload,
  ProductDto,
  ProductsQueryParams,
  ProductTypesDto,
} from '../types/product.types';

export const productsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getProducts: builder.query<
      PaginatedResponse<ProductDto>,
      ProductsQueryParams | void
    >({
      query: (params) => {
        const queryParams: Record<string, string> = {};
        if (params?.type?.trim()) queryParams.type = params.type.trim();
        if (params?.specification?.trim()) {
          queryParams.specification = params.specification.trim();
        }
        if (params?.search?.trim()) queryParams.search = params.search.trim();
        if (params?.page !== undefined) queryParams.page = String(params.page);
        if (params?.limit !== undefined) {
          queryParams.limit = String(params.limit);
        }

        return {
          url: '/products',
          params: Object.keys(queryParams).length > 0 ? queryParams : undefined,
        };
      },
      transformResponse: (
        items: ProductDto[],
        meta,
      ): PaginatedResponse<ProductDto> => {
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
                type: 'Products' as const,
                id,
              })),
              { type: 'Products', id: 'LIST' },
            ]
          : [{ type: 'Products', id: 'LIST' }],
    }),
    getProductTypes: builder.query<ProductTypesDto, void>({
      query: () => '/products/types',
      providesTags: [{ type: 'ProductTypes', id: 'LIST' }],
    }),
    uploadProductImage: builder.mutation<
      { url: string; publicId: string },
      FormData
    >({
      query: (formData) => ({
        url: '/products/upload-image',
        method: 'POST',
        body: formData,
      }),
    }),
    createProduct: builder.mutation<ProductDto, CreateProductPayload>({
      query: (body) => ({
        url: '/products',
        method: 'POST',
        body,
      }),
      async onQueryStarted(arg, { queryFulfilled }) {
        try {
          await queryFulfilled;
          markLocalInventoryMutation('product', 'created', arg.orderId);
        } catch {
          // Ignore failed mutation
        }
      },
      invalidatesTags: (_result, _error, arg) => [
        { type: 'Products', id: 'LIST' },
        { type: 'ProductTypes', id: 'LIST' },
        { type: 'Orders', id: 'LIST' },
        { type: 'Order', id: arg.orderId },
        { type: 'Analytics', id: 'SUMMARY' },
      ],
    }),
    deleteProduct: builder.mutation<
      DeleteResultDto,
      { id: number; orderId?: number }
    >({
      query: ({ id }) => ({
        url: `/products/${id}`,
        method: 'DELETE',
      }),
      async onQueryStarted(arg, { queryFulfilled }) {
        try {
          await queryFulfilled;
          markLocalInventoryMutation('product', 'deleted', arg.orderId);
        } catch {
          // Ignore failed mutation
        }
      },
      invalidatesTags: (_result, _error, arg) => [
        { type: 'Products', id: 'LIST' },
        { type: 'Products', id: arg.id },
        { type: 'ProductTypes', id: 'LIST' },
        { type: 'Orders', id: 'LIST' },
        { type: 'Analytics', id: 'SUMMARY' },
        ...(arg.orderId ? [{ type: 'Order' as const, id: arg.orderId }] : []),
      ],
    }),
  }),
});

export const {
  useGetProductsQuery,
  useGetProductTypesQuery,
  useUploadProductImageMutation,
  useCreateProductMutation,
  useDeleteProductMutation,
} = productsApi;
