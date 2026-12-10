import type {
  PriceDto,
  ProductDto,
} from '@/features/products/types/product.types';

export interface OrderSummaryDto {
  id: number;
  title: string;
  description: string | null;
  date: string;
  productsCount: number;
  totals: PriceDto[];
}

export interface OrderDetailDto extends OrderSummaryDto {
  products: ProductDto[];
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
}

export interface OrdersQueryParams {
  search?: string;
  page?: number;
  limit?: number;
}

export interface CreateOrderPayload {
  title: string;
  description?: string;
  date?: string;
  warehouseId: number;
}

export interface DeleteResultDto {
  deleted: boolean;
  id: number;
}
