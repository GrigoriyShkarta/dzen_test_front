import { Provider } from 'react-redux';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeStore } from '@/store';
import { setCredentials } from '@/store/authSlice';
import { SettingsPageClient } from './SettingsPageClient';

const mockUpdateProfileTrigger = vi.fn();
const mockChangePasswordTrigger = vi.fn();
const mockLogout = vi.fn();

vi.mock('@/components/providers/AuthProvider', () => ({
  useAuthActions: () => ({ logout: mockLogout }),
}));

vi.mock('@/features/auth/api/authApi', () => ({
  useUpdateProfileMutation: () => [
    mockUpdateProfileTrigger,
    { isLoading: false },
  ],
  useChangePasswordMutation: () => [
    mockChangePasswordTrigger,
    { isLoading: false },
  ],
}));

function makeAuthenticatedStore() {
  const store = makeStore();
  store.dispatch(
    setCredentials({
      accessToken: 'initial-jwt',
      user: {
        id: 1,
        email: 'demo@inventory.local',
        name: 'Demo User',
        role: 'ADMIN',
      },
    }),
  );
  return store;
}

describe('SettingsPageClient', () => {
  beforeEach(() => {
    window.localStorage.clear();
    mockUpdateProfileTrigger.mockReset();
    mockChangePasswordTrigger.mockReset();
    mockLogout.mockReset();
  });

  it('renders user profile values, updates profile, and stores new token', async () => {
    const user = userEvent.setup();
    const store = makeAuthenticatedStore();

    mockUpdateProfileTrigger.mockReturnValue({
      unwrap: () =>
        Promise.resolve({
          accessToken: 'updated-jwt',
          user: {
            id: 1,
            email: 'alex@inventory.local',
            name: 'Alexey',
            role: 'ADMIN',
          },
        }),
    });

    render(
      <Provider store={store}>
        <SettingsPageClient />
      </Provider>,
    );

    const nameInput = screen.getByLabelText('Имя *');
    const emailInput = screen.getByLabelText('Email *');
    expect(nameInput).toHaveValue('Demo User');
    expect(emailInput).toHaveValue('demo@inventory.local');

    await user.clear(nameInput);
    await user.type(nameInput, 'Alexey');
    await user.clear(emailInput);
    await user.type(emailInput, 'alex@inventory.local');
    await user.click(screen.getByRole('button', { name: 'Сохранить профиль' }));

    await waitFor(() => {
      expect(mockUpdateProfileTrigger).toHaveBeenCalledWith({
        name: 'Alexey',
        email: 'alex@inventory.local',
      });
    });

    expect(
      await screen.findByText('Данные профиля успешно обновлены.'),
    ).toBeInTheDocument();
    expect(store.getState().auth.user?.name).toBe('Alexey');
    expect(store.getState().auth.user?.email).toBe('alex@inventory.local');
    expect(store.getState().auth.accessToken).toBe('updated-jwt');
  });

  it('shows conflict error when updated email is already taken', async () => {
    const user = userEvent.setup();
    const store = makeAuthenticatedStore();

    mockUpdateProfileTrigger.mockReturnValue({
      unwrap: () => Promise.reject({ status: 409 }),
    });

    render(
      <Provider store={store}>
        <SettingsPageClient />
      </Provider>,
    );

    await user.click(screen.getByRole('button', { name: 'Сохранить профиль' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Пользователь с таким email уже существует.',
    );
  });

  it('validates password confirmation, handles wrong current password, and submits valid change', async () => {
    const user = userEvent.setup();
    const store = makeAuthenticatedStore();

    render(
      <Provider store={store}>
        <SettingsPageClient />
      </Provider>,
    );

    await user.type(screen.getByLabelText('Текущий пароль *'), 'Demo1234!');
    await user.type(screen.getByLabelText('Новый пароль *'), 'NewPass123!');
    await user.type(
      screen.getByLabelText('Подтверждение пароля *'),
      'Mismatch123!',
    );
    await user.click(screen.getByRole('button', { name: 'Сменить пароль' }));

    expect(
      await screen.findByText('Пароли не совпадают'),
    ).toBeInTheDocument();
    expect(mockChangePasswordTrigger).not.toHaveBeenCalled();

    mockChangePasswordTrigger.mockReturnValueOnce({
      unwrap: () => Promise.reject({ status: 400 }),
    });

    const confirmInput = screen.getByLabelText('Подтверждение пароля *');
    await user.clear(confirmInput);
    await user.type(confirmInput, 'NewPass123!');
    await user.click(screen.getByRole('button', { name: 'Сменить пароль' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Неверный текущий пароль.',
    );

    mockChangePasswordTrigger.mockReturnValueOnce({
      unwrap: () =>
        Promise.resolve({
          accessToken: 'pw-rotated-jwt',
          user: {
            id: 1,
            email: 'demo@inventory.local',
            name: 'Demo User',
            role: 'ADMIN',
          },
        }),
    });

    await user.click(screen.getByRole('button', { name: 'Сменить пароль' }));

    await waitFor(() => {
      expect(mockChangePasswordTrigger).toHaveBeenLastCalledWith({
        currentPassword: 'Demo1234!',
        newPassword: 'NewPass123!',
      });
    });

    expect(
      await screen.findByText('Пароль успешно изменён.'),
    ).toBeInTheDocument();
    expect(store.getState().auth.accessToken).toBe('pw-rotated-jwt');
  });

  it('rejects Cyrillic characters in both current and new password fields', async () => {
    const user = userEvent.setup();
    const store = makeAuthenticatedStore();

    render(
      <Provider store={store}>
        <SettingsPageClient />
      </Provider>,
    );

    await user.type(screen.getByLabelText('Текущий пароль *'), '111ффф222Ф');
    await user.type(screen.getByLabelText('Новый пароль *'), '111ффф222Ф');
    await user.type(
      screen.getByLabelText('Подтверждение пароля *'),
      '111ффф222Ф',
    );
    await user.click(screen.getByRole('button', { name: 'Сменить пароль' }));

    const errors = await screen.findAllByText(
      'Используйте только латинские буквы, цифры и спецсимволы',
    );
    expect(errors).toHaveLength(2);
    expect(mockChangePasswordTrigger).not.toHaveBeenCalled();
  });

  it('opens confirmation modal on logout click, supports cancel, and calls logout on confirm', async () => {
    const user = userEvent.setup();
    const store = makeAuthenticatedStore();
    mockLogout.mockResolvedValue(undefined);

    render(
      <Provider store={store}>
        <SettingsPageClient />
      </Provider>,
    );

    await user.click(
      screen.getByRole('button', { name: 'Выйти из аккаунта' }),
    );
    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(mockLogout).not.toHaveBeenCalled();

    await user.click(within(dialog).getByRole('button', { name: 'Отменить' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(mockLogout).not.toHaveBeenCalled();

    await user.click(
      screen.getByRole('button', { name: 'Выйти из аккаунта' }),
    );
    const confirmDialog = screen.getByRole('dialog');
    await user.click(
      within(confirmDialog).getByRole('button', { name: 'Выйти' }),
    );
    expect(mockLogout).toHaveBeenCalledTimes(1);
  });
});
