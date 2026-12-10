'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useActiveSessions } from '@/components/providers/SocketProvider';
import {
  BrandShieldIcon,
  ClockIcon,
  CloseIcon,
  Input,
  MenuIcon,
} from '@/components/ui';
import { formatClockDate } from '@/lib/format/date-format';
import { cn, getSocketStatusLabel } from '@/lib/helpers';
import { useI18n } from '@/lib/i18n';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { setSearchQuery, toggleMobileNav } from '@/store/uiSlice';
import styles from './TopMenu.module.scss';

export function TopMenu() {
  const dispatch = useAppDispatch();
  const searchQuery = useAppSelector((state) => state.ui.searchQuery);
  const isMobileNavOpen = useAppSelector((state) => state.ui.isMobileNavOpen);
  const { activeSessions, status } = useActiveSessions();
  const { locale, setLocale, t } = useI18n();

  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const initialTimerId = window.setTimeout(() => {
      setNow(new Date());
    }, 0);
    const intervalId = window.setInterval(() => {
      setNow(new Date());
    }, 1000);

    return () => {
      window.clearTimeout(initialTimerId);
      window.clearInterval(intervalId);
    };
  }, []);

  const clock = now ? formatClockDate(now, undefined, locale) : null;
  const statusText = getSocketStatusLabel(status, locale);

  return (
    <header className={styles['top-menu']}>
      <div className={styles['top-menu__left']}>
        <button
          type="button"
          className={styles['top-menu__menu-toggle']}
          aria-label={isMobileNavOpen ? t.topMenu.closeMenu : t.topMenu.openMenu}
          aria-expanded={isMobileNavOpen}
          onClick={() => dispatch(toggleMobileNav())}
        >
          <MenuIcon />
        </button>

        <Link href="/orders" className={styles['top-menu__brand']}>
          <BrandShieldIcon />
          <span>INVENTORY</span>
        </Link>

        <div className={styles['top-menu__search-wrap']}>
          <Input
            type="search"
            inputClassName={styles['top-menu__search-input']}
            placeholder={t.topMenu.searchPlaceholder}
            aria-label={t.topMenu.searchAriaLabel}
            value={searchQuery}
            onChange={(event) => dispatch(setSearchQuery(event.target.value))}
          />
          {searchQuery && (
            <button
              type="button"
              className={styles['top-menu__search-clear']}
              aria-label={t.topMenu.clearSearch}
              onClick={() => dispatch(setSearchQuery(''))}
            >
              <CloseIcon size={14} />
            </button>
          )}
        </div>
      </div>

      <div className={styles['top-menu__right']}>
        <div
          className={styles['top-menu__lang']}
          role="group"
          aria-label={t.topMenu.languageLabel}
        >
          <button
            type="button"
            className={cn(
              styles['top-menu__lang-btn'],
              locale === 'ru' && styles['top-menu__lang-btn--active'],
            )}
            aria-pressed={locale === 'ru'}
            onClick={() => setLocale('ru')}
          >
            RU
          </button>
          <button
            type="button"
            className={cn(
              styles['top-menu__lang-btn'],
              locale === 'en' && styles['top-menu__lang-btn--active'],
            )}
            aria-pressed={locale === 'en'}
            onClick={() => setLocale('en')}
          >
            EN
          </button>
        </div>

        <div
          className={styles['top-menu__clock']}
          aria-label={t.topMenu.clockAriaLabel}
        >
          <span className={styles['top-menu__weekday']}>
            {clock?.weekday ?? '—'}
          </span>
          <div className={styles['top-menu__datetime']}>
            <span>{clock?.fullDate ?? '—'}</span>
            <span className={styles['top-menu__time']}>
              <ClockIcon />
              <span>{clock?.time ?? '--:--'}</span>
            </span>
          </div>
        </div>

        <div
          className={styles['top-menu__sessions']}
          title={`${t.topMenu.wsStatusTitle}: ${statusText}`}
          aria-live="polite"
        >
          <span
            className={cn(
              styles['top-menu__sessions-dot'],
              styles[`top-menu__sessions-dot--${status}`],
            )}
            aria-hidden="true"
          />
          <span className={styles['top-menu__sessions-label']}>
            {t.topMenu.activeTabs}
          </span>
          <span
            className={styles['top-menu__sessions-count']}
            data-testid="active-sessions-count"
          >
            {activeSessions !== null ? activeSessions : '—'}
          </span>
        </div>
      </div>
    </header>
  );
}
