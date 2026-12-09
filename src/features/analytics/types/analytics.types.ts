export interface AnalyticsTotals {
  usd: number;
  uah: number;
}

export interface OrdersByMonthItem {
  month: string;
  ordersCount: number;
  productsCount: number;
  usd: number;
  uah: number;
}

export interface ProductsByTypeItem {
  type: string;
  count: number;
  usd: number;
  uah: number;
}

export interface ConditionBreakdown {
  newCount: number;
  usedCount: number;
}

export interface WarrantyBreakdown {
  activeCount: number;
  expiredCount: number;
}

export interface AnalyticsSummaryDto {
  ordersCount: number;
  productsCount: number;
  totals: AnalyticsTotals;
  ordersByMonth: OrdersByMonthItem[];
  productsByType: ProductsByTypeItem[];
  condition: ConditionBreakdown;
  warranty: WarrantyBreakdown;
}
