import type { ProductDto } from '@/features/products/types/product.types';
import type {
  DeleteResultDto,
  PaginatedResponse,
  PriceDto,
} from '@/types/common.types';

export type { DeleteResultDto, PaginatedResponse, PriceDto };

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
