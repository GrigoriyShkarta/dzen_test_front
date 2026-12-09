'use client';

import { useId } from 'react';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
} from '@/components/ui/icons/Icons';
import { Select } from '@/components/ui/select/Select';
import {
  buildPaginationTokens,
  cn,
  getPaginationBounds,
  PAGE_SIZE_OPTIONS,
  type PageSizeOption,
  parsePageSize,
} from '@/lib/helpers';
import { useI18n } from '@/lib/i18n';
import styles from './Pagination.module.scss';

export interface PaginationProps {
  currentPage: number;
  pageSize: PageSizeOption;
  totalItems: number;
  compact?: boolean;
  disabled?: boolean;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: PageSizeOption) => void;
}

export function Pagination({
  currentPage,
  pageSize,
  totalItems,
  compact = false,
  disabled = false,
  onPageChange,
  onPageSizeChange,
}: PaginationProps) {
  const { t } = useI18n();
  const sizeSelectId = useId();

  const { totalPages, safePage, rangeStart, rangeEnd } = getPaginationBounds(
    currentPage,
    pageSize,
    totalItems,
  );

  const tokens = buildPaginationTokens(safePage, totalPages);

  const sizeOptions = PAGE_SIZE_OPTIONS.map((option) => ({
    value: String(option),
    label: String(option),
  }));

  if (totalItems <= 0) {
    return null;
  }

  return (
    <nav
      className={cn(
        styles['pagination-bar'],
        compact && styles['pagination-bar--compact'],
      )}
      aria-label={t.pagination.navAriaLabel}
      data-testid="pagination-bar"
    >
      <div className={styles['pagination-bar__meta']}>
        <span className={styles['pagination-bar__range']}>
          {t.pagination.showing}{' '}
          <strong>
            {rangeStart}–{rangeEnd}
          </strong>{' '}
          {t.pagination.of} <strong>{totalItems}</strong>
        </span>

        <Select
          id={sizeSelectId}
          label={t.pagination.perPage}
          inline
          selectSize="sm"
          disabled={disabled}
          wrapperClassName={styles['pagination-bar__size']}
          selectClassName={styles['pagination-bar__size-select']}
          options={sizeOptions}
          value={String(pageSize)}
          onChange={(event) => {
            onPageSizeChange(parsePageSize(event.target.value));
          }}
        />
      </div>

      {totalPages > 1 && (
        <div className={styles['pagination-bar__controls']}>
          <button
            type="button"
            className={styles['pagination-bar__btn']}
            aria-label={t.pagination.prevPageAria}
            disabled={disabled || safePage <= 1}
            onClick={() => onPageChange(safePage - 1)}
          >
            <ChevronLeftIcon size={15} />
          </button>

          {tokens.map((token) => {
            if (token === 'start-ellipsis' || token === 'end-ellipsis') {
              return (
                <span
                  key={token}
                  className={styles['pagination-bar__ellipsis']}
                  aria-hidden="true"
                >
                  …
                </span>
              );
            }

            const isActive = token === safePage;
            return (
              <button
                key={token}
                type="button"
                className={cn(
                  styles['pagination-bar__btn'],
                  isActive && styles['pagination-bar__btn--active'],
                )}
                aria-label={`${t.pagination.pageAria} ${token}`}
                aria-current={isActive ? 'page' : undefined}
                disabled={disabled}
                onClick={() => {
                  if (!isActive) {
                    onPageChange(token);
                  }
                }}
              >
                {token}
              </button>
            );
          })}

          <button
            type="button"
            className={styles['pagination-bar__btn']}
            aria-label={t.pagination.nextPageAria}
            disabled={disabled || safePage >= totalPages}
            onClick={() => onPageChange(safePage + 1)}
          >
            <ChevronRightIcon size={15} />
          </button>
        </div>
      )}
    </nav>
  );
}
