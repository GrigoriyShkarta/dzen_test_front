import { Provider } from 'react-redux';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeStore } from '@/store';
import { AuthPageClient } from './AuthPageClient';

const mockReplace = vi.fn();
const mockLoginTrigger = vi.fn();
const mockRegisterTrigger = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: mockReplace }),
}));

vi.mock('@/features/auth/api/authApi', () => ({
  useLoginMutation: () => [mockLoginTrigger, { isLoading: false }],
  useRegisterMutation: () => [mockRegisterTrigger, { isLoading: false }],
}));

describe('AuthPageClient', () => {
  beforeEach(() => {
    window.localStorage.clear();
    mockReplace.mockReset();
    mockLoginTrigger.mockReset();
    mockRegisterTrigger.mockReset();
  });

  it('validates login fields, submits LoginForm, and does not render demo controls', async () => {
    const user = userEvent.setup();
    const store = makeStore();

    mockLoginTrigger.mockReturnValue({
      unwrap: () =>
        Promise.resolve({
          accessToken: 'login-jwt-token',
          user: {
            id: 1,
            email: 'user@example.com',
            name: 'Alex',
            role: 'USER',
          },
        }),
    });

    render(
      <Provider store={store}>
        <AuthPageClient />
      </Provider>,
    );

    expect(
      screen.queryByRole('button', { name: 'Заполнить демо' }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Войти' }));
    expect(await screen.findByText('Введите email')).toBeInTheDocument();
    expect(screen.getByText('Введите пароль')).toBeInTheDocument();
    expect(mockLoginTrigger).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText('Email *'), 'user@example.com');
    await user.type(screen.getByLabelText('Пароль *'), 'StrongPass123!');
    await user.click(screen.getByRole('button', { name: 'Войти' }));

    await waitFor(() => {
      expect(mockLoginTrigger).toHaveBeenCalledWith({
        email: 'user@example.com',
        password: 'StrongPass123!',
      });
    });

    expect(store.getState().auth.accessToken).toBe('login-jwt-token');
    expect(store.getState().auth.status).toBe('authenticated');
    expect(window.localStorage.length).toBe(0);
    expect(mockReplace).toHaveBeenCalledWith('/orders');
  });

  it('displays error message when login fails', async () => {
    const user = userEvent.setup();
    const store = makeStore();

    mockLoginTrigger.mockReturnValue({
      unwrap: () => Promise.reject({ status: 401 }),
    });

    render(
      <Provider store={store}>
        <AuthPageClient />
      </Provider>,
    );

    await user.type(screen.getByLabelText('Email *'), 'user@example.com');
    await user.type(screen.getByLabelText('Пароль *'), 'WrongPass123');
    await user.click(screen.getByRole('button', { name: 'Войти' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Неверный email или пароль.',
    );
  });

  it('switches to RegisterForm, handles 409 conflict, and submits registration', async () => {
    const user = userEvent.setup();
    const store = makeStore();

    mockRegisterTrigger.mockReturnValueOnce({
      unwrap: () => Promise.reject({ status: 409 }),
    });

    render(
      <Provider store={store}>
        <AuthPageClient />
      </Provider>,
    );

    await user.click(screen.getByRole('tab', { name: 'Регистрация' }));
    await user.type(screen.getByLabelText('Имя *'), 'New User');
    await user.type(screen.getByLabelText('Email *'), 'new@example.com');
    await user.type(screen.getByLabelText('Пароль *'), 'StrongPass123!');
    await user.click(
      screen.getByRole('button', { name: 'Зарегистрироваться' }),
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Пользователь с таким email уже существует.',
    );

    mockRegisterTrigger.mockReturnValueOnce({
      unwrap: () =>
        Promise.resolve({
          accessToken: 'reg-jwt-token',
          user: {
            id: 2,
            email: 'new@example.com',
            name: 'New User',
            role: 'USER',
          },
        }),
    });

    await user.click(
      screen.getByRole('button', { name: 'Зарегистрироваться' }),
    );

    await waitFor(() => {
      expect(mockRegisterTrigger).toHaveBeenLastCalledWith({
        name: 'New User',
        email: 'new@example.com',
        password: 'StrongPass123!',
      });
    });

    expect(store.getState().auth.accessToken).toBe('reg-jwt-token');
    expect(mockReplace).toHaveBeenCalledWith('/orders');
  });

  it('enforces password validation rules on login and registration forms', async () => {
    const user = userEvent.setup();
    const store = makeStore();

    render(
      <Provider store={store}>
        <AuthPageClient />
      </Provider>,
    );

    await user.type(screen.getByLabelText('Email *'), 'user@example.com');
    await user.type(screen.getByLabelText('Пароль *'), 'short');
    await user.click(screen.getByRole('button', { name: 'Войти' }));
    expect(
      await screen.findByText('Пароль должен содержать минимум 8 символов'),
    ).toBeInTheDocument();

    const loginPass = screen.getByLabelText('Пароль *');
    await user.clear(loginPass);
    await user.type(loginPass, 'has space 123');
    await user.click(screen.getByRole('button', { name: 'Войти' }));
    expect(
      await screen.findByText('Пароль не должен содержать пробелы'),
    ).toBeInTheDocument();
    expect(mockLoginTrigger).not.toHaveBeenCalled();

    await user.click(screen.getByRole('tab', { name: 'Регистрация' }));
    await user.type(screen.getByLabelText('Имя *'), 'Alex');
    await user.type(screen.getByLabelText('Email *'), 'alex@example.com');
    await user.type(screen.getByLabelText('Пароль *'), 'Пароль1234');
    await user.click(
      screen.getByRole('button', { name: 'Зарегистрироваться' }),
    );
    expect(
      await screen.findByText(
        'Используйте только латинские буквы, цифры и спецсимволы',
      ),
    ).toBeInTheDocument();

    const regPass = screen.getByLabelText('Пароль *');
    await user.clear(regPass);
    await user.type(regPass, 'lowercase1');
    await user.click(
      screen.getByRole('button', { name: 'Зарегистрироваться' }),
    );
    expect(
      await screen.findByText(
        'Пароль должен содержать хотя бы одну заглавную букву',
      ),
    ).toBeInTheDocument();

    await user.clear(regPass);
    await user.type(regPass, 'NoDigitsHere');
    await user.click(
      screen.getByRole('button', { name: 'Зарегистрироваться' }),
    );
    expect(
      await screen.findByText('Пароль должен содержать хотя бы одну цифру'),
    ).toBeInTheDocument();
    expect(mockRegisterTrigger).not.toHaveBeenCalled();
  });

  it('toggles password visibility when clicking the eye button', async () => {
    const user = userEvent.setup();
    const store = makeStore();

    render(
      <Provider store={store}>
        <AuthPageClient />
      </Provider>,
    );

    const passwordInput = screen.getByLabelText('Пароль *');
    expect(passwordInput).toHaveAttribute('type', 'password');

    const showBtn = screen.getByRole('button', { name: 'Показать пароль' });
    await user.click(showBtn);
    expect(passwordInput).toHaveAttribute('type', 'text');

    const hideBtn = screen.getByRole('button', { name: 'Скрыть пароль' });
    await user.click(hideBtn);
    expect(passwordInput).toHaveAttribute('type', 'password');
  });
});
