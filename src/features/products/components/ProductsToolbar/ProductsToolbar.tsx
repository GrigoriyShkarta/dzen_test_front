'use client';

import { Select } from '@/components/ui';
import type { ProductTypesDto } from '@/features/products/types/product.types';
import { formatCurrencyAmount } from '@/lib/format/currency-format';
import { useI18n } from '@/lib/i18n';
import type { InventoryBatchSummary } from '@/lib/wasm';
import pageHeaderStyles from '@/styles/page-header.module.scss';

interface ProductsToolbarProps {
  totalProducts: number;
  inventorySummary: InventoryBatchSummary | null;
  typesData: ProductTypesDto | undefined;
  productTypeFilter: string;
  productSpecificationFilter: string;
  onTypeFilterChange: (value: string) => void;
  onSpecificationFilterChange: (value: string) => void;
}

export function ProductsToolbar({
  totalProducts,
  inventorySummary,
  typesData,
  productTypeFilter,
  productSpecificationFilter,
  onTypeFilterChange,
  onSpecificationFilterChange,
}: ProductsToolbarProps) {
  const { t } = useI18n();

  const typeOptions = [
    { value: '', label: t.products.allTypesOption },
    ...(typesData?.types ?? []).map((type) => ({
      value: type,
      label: type,
    })),
  ];

  const specificationOptions = [
    { value: '', label: t.products.allSpecificationsOption },
    ...(typesData?.specifications ?? []).map((spec) => ({
      value: spec,
      label: spec,
    })),
  ];

  const pageSummaryLabel = t.products.pageSummaryPrefix
    .replace('{pageCount}', String(inventorySummary?.count ?? 0))
    .replace('{totalCount}', String(totalProducts));

  const summaryTooltip = inventorySummary
    ? `${pageSummaryLabel} • ∑ ${formatCurrencyAmount(inventorySummary.totalUsd, 'USD')} / ${formatCurrencyAmount(inventorySummary.totalUah, 'UAH')} • ${t.products.conditionNew}: ${inventorySummary.newCount}, ${t.products.conditionUsed}: ${inventorySummary.usedCount}`
    : undefined;

  return (
    <div className={pageHeaderStyles['page-header']}>
      <h1
        className={pageHeaderStyles['page-header__title']}
        title={summaryTooltip}
        data-wasm-engine={inventorySummary?.engine}
      >
        {t.products.pageTitle} / {totalProducts}
      </h1>

      <Select
        id="product-type-filter"
        label={t.products.typeFilterLabel}
        inline
        selectSize="sm"
        wrapperClassName={pageHeaderStyles['page-header__filter']}
        selectClassName={pageHeaderStyles['page-header__filter-select']}
        options={typeOptions}
        value={productTypeFilter}
        onChange={(event) => onTypeFilterChange(event.target.value)}
      />

      <Select
        id="product-specification-filter"
        label={t.products.specificationFilterLabel}
        inline
        selectSize="sm"
        wrapperClassName={pageHeaderStyles['page-header__filter']}
        selectClassName={pageHeaderStyles['page-header__filter-select']}
        options={specificationOptions}
        value={productSpecificationFilter}
        onChange={(event) => onSpecificationFilterChange(event.target.value)}
      />
    </div>
  );
}
