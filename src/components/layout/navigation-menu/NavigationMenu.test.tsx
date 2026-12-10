import { Provider } from 'react-redux';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { makeStore } from '@/store';
import { setCredentials } from '@/store/authSlice';
import { NavigationMenu } from './NavigationMenu';

vi.mock('next/navigation', () => ({
  usePathname: () => '/settings',
}));

describe('NavigationMenu', () => {
  it('renders Orders, Products, Settings links, avatar settings link, and user info without logout button', () => {
    const store = makeStore();
    store.dispatch(
      setCredentials({
        accessToken: 'jwt-nav-token',
        user: {
          id: 1,
          email: 'demo@inventory.local',
          name: 'Demo User',
          role: 'ADMIN',
        },
      }),
    );

    render(
      <Provider store={store}>
        <NavigationMenu />
      </Provider>,
    );

    expect(screen.getByRole('link', { name: 'Приход' })).toHaveAttribute(
      'href',
      '/orders',
    );
    expect(screen.getByRole('link', { name: 'Продукты' })).toHaveAttribute(
      'href',
      '/products',
    );
    expect(screen.getByRole('link', { name: 'Аналитика' })).toHaveAttribute(
      'href',
      '/analytics',
    );
    expect(screen.getByRole('link', { name: 'Карта' })).toHaveAttribute(
      'href',
      '/map',
    );

    const settingsNavLink = screen.getByRole('link', { name: 'Настройки' });
    expect(settingsNavLink).toHaveAttribute('href', '/settings');
    expect(settingsNavLink).toHaveAttribute('aria-current', 'page');

    const avatarSettingsLink = screen.getByRole('link', {
      name: 'Перейти в настройки',
    });
    expect(avatarSettingsLink).toHaveAttribute('href', '/settings');

    expect(screen.getByText('Demo User')).toBeInTheDocument();
    expect(screen.getByText('demo@inventory.local')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Выйти из аккаунта' }),
    ).not.toBeInTheDocument();
  });
});
