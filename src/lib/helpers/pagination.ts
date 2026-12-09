export const PAGE_SIZE_OPTIONS = [10, 20, 50] as const;

export type PageSizeOption = (typeof PAGE_SIZE_OPTIONS)[number];

export const DEFAULT_PAGE_SIZE: PageSizeOption = 10;

export type PaginationToken = number | 'start-ellipsis' | 'end-ellipsis';

export function isValidPageSize(value: number): value is PageSizeOption {
  return value === 10 || value === 20 || value === 50;
}

export function parsePageSize(
  raw: string | number | null | undefined,
): PageSizeOption {
  const numeric = typeof raw === 'number' ? raw : Number(raw);
  return isValidPageSize(numeric) ? numeric : DEFAULT_PAGE_SIZE;
}

export function getPaginationBounds(
  currentPage: number,
  pageSize: number,
  totalItems: number,
): {
  totalPages: number;
  safePage: number;
  rangeStart: number;
  rangeEnd: number;
} {
  const safeTotal = Math.max(0, totalItems);
  const safeSize = Math.max(1, pageSize);
  const totalPages = Math.max(1, Math.ceil(safeTotal / safeSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);

  if (safeTotal === 0) {
    return {
      totalPages: 1,
      safePage: 1,
      rangeStart: 0,
      rangeEnd: 0,
    };
  }

  const rangeStart = (safePage - 1) * safeSize + 1;
  const rangeEnd = Math.min(safePage * safeSize, safeTotal);

  return {
    totalPages,
    safePage,
    rangeStart,
    rangeEnd,
  };
}

export function buildPaginationTokens(
  currentPage: number,
  totalPages: number,
): PaginationToken[] {
  if (totalPages <= 1) {
    return [1];
  }

  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const safePage = Math.min(Math.max(1, currentPage), totalPages);

  if (safePage <= 4) {
    return [1, 2, 3, 4, 5, 'end-ellipsis', totalPages];
  }

  if (safePage >= totalPages - 3) {
    return [
      1,
      'start-ellipsis',
      totalPages - 4,
      totalPages - 3,
      totalPages - 2,
      totalPages - 1,
      totalPages,
    ];
  }

  return [
    1,
    'start-ellipsis',
    safePage - 1,
    safePage,
    safePage + 1,
    'end-ellipsis',
    totalPages,
  ];
}
