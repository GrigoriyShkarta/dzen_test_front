export interface PriceDto {
  value: number;
  symbol: string;
  isDefault: boolean;
}

export interface GuaranteeDto {
  start: string;
  end: string;
}

export interface ProductDto {
  id: number;
  serialNumber: string;
  isNew: boolean;
  photo: string | null;
  title: string;
  type: string;
  specification: string;
  guarantee: GuaranteeDto;
  price: PriceDto[];
  orderId: number;
  orderTitle: string;
  date: string;
}

export interface ProductTypesDto {
  types: string[];
  specifications: string[];
}

export interface ProductsQueryParams {
  type?: string;
  specification?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface CreateProductPricePayload {
  value: number;
  symbol: string;
  isDefault: boolean;
}

export interface CreateProductPayload {
  title: string;
  serialNumber: string;
  type: string;
  specification: string;
  isNew: boolean;
  photo?: string | null;
  orderId: number;
  guaranteeStart: string;
  guaranteeEnd: string;
  date?: string;
  prices: CreateProductPricePayload[];
}
