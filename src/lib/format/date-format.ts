import type { Locale } from '@/lib/i18n/types';

export const DEFAULT_LOCALE: Locale = 'ru';

const INTL_LOCALES: Record<Locale, string> = {
  ru: 'ru-RU',
  en: 'en-US',
};

const SHORT_MONTHS: Record<Locale, readonly string[]> = {
  ru: [
    'Янв',
    'Фев',
    'Мар',
    'Апр',
    'Май',
    'Июн',
    'Июл',
    'Авг',
    'Сен',
    'Окт',
    'Ноя',
    'Дек',
  ],
  en: [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ],
};

const WEEKDAYS: Record<Locale, readonly string[]> = {
  ru: [
    'Воскресенье',
    'Понедельник',
    'Вторник',
    'Среда',
    'Четверг',
    'Пятница',
    'Суббота',
  ],
  en: [
    'Sunday',
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
  ],
};

function parseDateSafe(input: string | Date | null | undefined): Date | null {
  if (input === null || input === undefined || input === '') {
    return null;
  }
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return date;
}

function padTwo(value: number): string {
  return String(value).padStart(2, '0');
}

/**
 * Formats an instant in UTC as "MM / DD" (e.g. "06 / 29").
 */
export function formatShortMonthDay(
  input: string | Date | null | undefined,
): string {
  const date = parseDateSafe(input);
  if (!date) return '—';

  const month = padTwo(date.getUTCMonth() + 1);
  const day = padTwo(date.getUTCDate());
  return `${month} / ${day}`;
}

/**
 * Formats an instant in UTC as "DD / MMM / YYYY" in the active locale.
 */
export function formatLongSlashDate(
  input: string | Date | null | undefined,
  locale: Locale = DEFAULT_LOCALE,
): string {
  const date = parseDateSafe(input);
  if (!date) return '—';

  const day = padTwo(date.getUTCDate());
  const monthLabel = SHORT_MONTHS[locale][date.getUTCMonth()];
  const year = date.getUTCFullYear();
  return `${day} / ${monthLabel} / ${year}`;
}

/**
 * Formats a warranty date in UTC as "DD / MM / YYYY" (e.g. "06 / 04 / 2017").
 */
export function formatGuaranteeDate(
  input: string | Date | null | undefined,
): string {
  const date = parseDateSafe(input);
  if (!date) return '—';

  const day = padTwo(date.getUTCDate());
  const month = padTwo(date.getUTCMonth() + 1);
  const year = date.getUTCFullYear();
  return `${day} / ${month} / ${year}`;
}

/**
 * Formats a warranty date in UTC as "DD MMM YYYY" in the active locale.
 */
export function formatGuaranteeReadable(
  input: string | Date | null | undefined,
  locale: Locale = DEFAULT_LOCALE,
): string {
  const date = parseDateSafe(input);
  if (!date) return '—';

  const day = padTwo(date.getUTCDate());
  const monthLabel = SHORT_MONTHS[locale][date.getUTCMonth()];
  const year = date.getUTCFullYear();
  return `${day} ${monthLabel} ${year}`;
}

export interface ClockDisplay {
  weekday: string;
  fullDate: string;
  time: string;
}

/**
 * Formats the live TopMenu clock using explicit locale & optional IANA timezone.
 */
export function formatClockDate(
  input: Date | string | null | undefined,
  timeZone?: string,
  locale: Locale = DEFAULT_LOCALE,
): ClockDisplay {
  const date = parseDateSafe(input);
  if (!date) {
    return { weekday: '—', fullDate: '—', time: '--:--' };
  }

  const partsFormatter = new Intl.DateTimeFormat(INTL_LOCALES[locale], {
    timeZone,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    weekday: 'long',
    hour12: false,
  });

  const parts = partsFormatter.formatToParts(date);
  const lookup = (type: Intl.DateTimeFormatPartTypes): string =>
    parts.find((p) => p.type === type)?.value ?? '';

  const day = padTwo(Number(lookup('day')));
  const monthIndex = Number(lookup('month')) - 1;
  const monthLabel = SHORT_MONTHS[locale][monthIndex] ?? '';
  const year = lookup('year');
  const hour = padTwo(Number(lookup('hour')) % 24);
  const minute = padTwo(Number(lookup('minute')));

  const rawWeekday = lookup('weekday');
  const weekday =
    rawWeekday.length > 0
      ? rawWeekday.charAt(0).toUpperCase() + rawWeekday.slice(1)
      : WEEKDAYS[locale][date.getDay()];

  return {
    weekday,
    fullDate: `${day} ${monthLabel}, ${year}`,
    time: `${hour}:${minute}`,
  };
}
