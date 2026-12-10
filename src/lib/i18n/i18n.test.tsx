import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { formatClockDate, formatLongSlashDate } from '@/lib/format/date-format';
import { getProductStatusLabel, pluralizeProducts } from '@/lib/helpers';
import { I18nProvider, useI18n } from './I18nProvider';

function I18nHarness() {
  const { locale, setLocale, t } = useI18n();

  return (
    <div>
      <span data-testid="locale">{locale}</span>
      <span data-testid="orders-title">{t.orders.pageTitle}</span>
      <button type="button" onClick={() => setLocale('en')}>
        Switch EN
      </button>
      <button type="button" onClick={() => setLocale('ru')}>
        Switch RU
      </button>
    </div>
  );
}

describe('i18n', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('switches between ru and en, persists to localStorage, and restores on mount', async () => {
    const user = userEvent.setup();
    const { unmount } = render(
      <I18nProvider>
        <I18nHarness />
      </I18nProvider>,
    );

    expect(screen.getByTestId('locale')).toHaveTextContent('ru');
    expect(screen.getByTestId('orders-title')).toHaveTextContent('Приходы');

    await user.click(screen.getByRole('button', { name: 'Switch EN' }));
    expect(screen.getByTestId('locale')).toHaveTextContent('en');
    expect(screen.getByTestId('orders-title')).toHaveTextContent('Orders');
    expect(window.localStorage.getItem('dzen_locale')).toBe('en');

    unmount();

    render(
      <I18nProvider>
        <I18nHarness />
      </I18nProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('locale')).toHaveTextContent('en');
    });
    expect(screen.getByTestId('orders-title')).toHaveTextContent('Orders');
  });

  it('formats dates, plurals, and product labels in English', () => {
    expect(formatLongSlashDate('2017-04-06T12:09:33.000Z', 'en')).toBe(
      '06 / Apr / 2017',
    );
    expect(formatClockDate('2017-04-06T12:09:33.000Z', 'UTC', 'en')).toEqual({
      weekday: 'Thursday',
      fullDate: '06 Apr, 2017',
      time: '12:09',
    });
    expect(pluralizeProducts(1, 'en')).toBe('Product');
    expect(pluralizeProducts(3, 'en')).toBe('Products');
    expect(getProductStatusLabel(true, 'en')).toBe('Available');
    expect(getProductStatusLabel(false, 'en')).toBe('In repair');
  });
});
