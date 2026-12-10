'use client';

import {
  formatLongSlashDate,
  formatShortMonthDay,
} from '@/lib/format/date-format';
import { cn } from '@/lib/helpers';
import { useI18n } from '@/lib/i18n';
import styles from './DateStack.module.scss';

export interface DateStackProps {
  date: string | Date | null | undefined;
  align?: 'center' | 'left';
  className?: string;
}

export function DateStack({
  date,
  align = 'center',
  className,
}: DateStackProps) {
  const { locale } = useI18n();

  return (
    <div
      className={cn(
        styles['date-stack'],
        align === 'left' && styles['date-stack--left'],
        className,
      )}
    >
      <span className={styles['date-stack__short']}>
        {formatShortMonthDay(date)}
      </span>
      <span className={styles['date-stack__long']}>
        {formatLongSlashDate(date, locale)}
      </span>
    </div>
  );
}
