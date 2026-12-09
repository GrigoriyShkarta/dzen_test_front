import { describe, expect, it } from 'vitest';
import {
  formatClockDate,
  formatGuaranteeDate,
  formatGuaranteeReadable,
  formatLongSlashDate,
  formatShortMonthDay,
} from './date-format';

describe('date-format utilities', () => {
  const sampleIso = '2017-04-06T12:09:33.000Z';

  it('formats order dates in both short and long slash formats', () => {
    expect(formatShortMonthDay(sampleIso)).toBe('04 / 06');
    expect(formatLongSlashDate(sampleIso)).toBe('06 / Апр / 2017');
  });

  it('formats guarantee dates in numeric and readable formats', () => {
    expect(formatGuaranteeDate(sampleIso)).toBe('06 / 04 / 2017');
    expect(formatGuaranteeReadable(sampleIso)).toBe('06 Апр 2017');
  });

  it('formats live clock date in explicit locale and timezone', () => {
    const result = formatClockDate(sampleIso, 'UTC');
    expect(result).toEqual({
      weekday: 'Четверг',
      fullDate: '06 Апр, 2017',
      time: '12:09',
    });
  });

  it('handles null, undefined, empty, and invalid dates safely', () => {
    expect(formatShortMonthDay(null)).toBe('—');
    expect(formatLongSlashDate(undefined)).toBe('—');
    expect(formatGuaranteeDate('')).toBe('—');
    expect(formatGuaranteeReadable('not-a-date')).toBe('—');
    expect(formatClockDate('invalid')).toEqual({
      weekday: '—',
      fullDate: '—',
      time: '--:--',
    });
  });
});
