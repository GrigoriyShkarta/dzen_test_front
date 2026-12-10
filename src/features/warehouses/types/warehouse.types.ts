export interface WarehouseTotals {
  usd: number;
  uah: number;
}

export interface WarehouseDto {
  id: number;
  name: string;
  city: string;
  address: string;
  latitude: number;
  longitude: number;
  ordersCount: number;
  productsCount: number;
  totals: WarehouseTotals;
}
