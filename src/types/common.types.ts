export interface PaginatedResponse<T> {
  items: T[];
  total: number;
}

export interface DeleteResultDto {
  deleted: boolean;
  id: number;
}

export interface PriceDto {
  value: number;
  symbol: string;
  isDefault: boolean;
}
