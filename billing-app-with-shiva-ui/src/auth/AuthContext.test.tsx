import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { AuthProvider, useAuth } from './AuthContext.js';
import { _setConfigForTest, _resetConfigCache } from '../lib/runtime-config.js';

function TestConsumer() {
  const { user, signIn, signOut, apiClient } = useAuth();
  return (
    <div>
      <div data-testid="user-role">{user?.role ?? 'none'}</div>
      <button
        onClick={() => signIn('test-token', { id: '1', email: 'test@test.com', role: 'staff' })}
        data-testid="sign-in-btn"
      >
        Sign In
      </button>
      <button onClick={signOut} data-testid="sign-out-btn">
        Sign Out
      </button>
      <button onClick={() => apiClient.request('/api/test')} data-testid="api-btn">
        Make Request
      </button>
    </div>
  );
}

function renderWithRouter() {
  const router = createMemoryRouter(
    [
      {
        path: '/dashboard',
        element: (
          <AuthProvider>
            <TestConsumer />
          </AuthProvider>
        ),
      },
      {
        path: '/sign-in',
        element: <div data-testid="sign-in-page">Sign In Page</div>,
      },
    ],
    { initialEntries: ['/dashboard'] },
  );
  return render(<RouterProvider router={router} />);
}

describe('AuthContext', () => {
  beforeEach(() => {
    _resetConfigCache();
    _setConfigForTest({ apiBaseUrl: 'http://localhost:9999' });
  });

  it('provides null user initially', () => {
    renderWithRouter();
    expect(screen.getByTestId('user-role').textContent).toBe('none');
  });

  it('updates user after signIn', async () => {
    renderWithRouter();
    await userEvent.click(screen.getByTestId('sign-in-btn'));
    expect(screen.getByTestId('user-role').textContent).toBe('staff');
  });

  it('clears user and navigates to sign-in after signOut', async () => {
    renderWithRouter();
    await userEvent.click(screen.getByTestId('sign-in-btn'));
    await userEvent.click(screen.getByTestId('sign-out-btn'));
    expect(screen.getByTestId('sign-in-page')).toBeInTheDocument();
  });

  it('clears in-memory token and navigates to sign-in on 401 response', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('Unauthorized', { status: 401 })),
    );

    renderWithRouter();
    await userEvent.click(screen.getByTestId('sign-in-btn'));
    expect(screen.getByTestId('user-role').textContent).toBe('staff');

    await act(async () => {
      await userEvent.click(screen.getByTestId('api-btn'));
    });

    expect(screen.getByTestId('sign-in-page')).toBeInTheDocument();

    vi.unstubAllGlobals();
  });

  it('throws when useAuth is used outside AuthProvider', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<TestConsumer />)).toThrow('useAuth must be used within AuthProvider');
    spy.mockRestore();
  });
});
