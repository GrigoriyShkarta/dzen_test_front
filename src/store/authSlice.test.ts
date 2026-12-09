import { describe, expect, it } from 'vitest';
import authReducer, {
  clearAuth,
  setAccessToken,
  setAuthStatus,
  setCredentials,
  setUser,
} from './authSlice';

describe('authSlice', () => {
  const sampleUser = {
    id: 1,
    email: 'demo@inventory.local',
    name: 'Demo User',
    role: 'ADMIN',
  };

  it('sets credentials and marks status authenticated', () => {
    const next = authReducer(
      undefined,
      setCredentials({
        accessToken: 'jwt-123',
        user: sampleUser,
      }),
    );

    expect(next).toEqual({
      accessToken: 'jwt-123',
      user: sampleUser,
      status: 'authenticated',
    });
  });

  it('updates token, user, status, and clears auth cleanly', () => {
    let state = authReducer(undefined, setAuthStatus('checking'));
    expect(state.status).toBe('checking');

    state = authReducer(state, setAccessToken('token-abc'));
    state = authReducer(state, setUser(sampleUser));
    expect(state.status).toBe('authenticated');
    expect(state.user).toEqual(sampleUser);

    state = authReducer(state, clearAuth());
    expect(state).toEqual({
      accessToken: null,
      user: null,
      status: 'unauthenticated',
    });
  });
});
