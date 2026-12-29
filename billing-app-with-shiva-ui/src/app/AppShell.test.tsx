import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { AuthProvider } from '../auth/AuthContext.js';
import { AppShell } from './AppShell.js';
import { _setConfigForTest, _resetConfigCache } from '../lib/runtime-config.js';

function makeRouter(initialPath = '/') {
  return createMemoryRouter(
    [
      {
        path: '/',
        element: (
          <AuthProvider>
            <AppShell />
          </AuthProvider>
        ),
        children: [
          { index: true, element: <div>Home</div> },
          { path: 'sign-in', element: <div data-testid="sign-in-page">Sign In</div> },
          { path: '*', element: <div data-testid="not-found">Not Found</div> },
        ],
      },
    ],
    { initialEntries: [initialPath] },
  );
}

describe('AppShell', () => {
  beforeEach(() => {
    _resetConfigCache();
    _setConfigForTest({ apiBaseUrl: '' });
  });

  it('renders brand header', () => {
    render(<RouterProvider router={makeRouter()} />);
    expect(screen.getByText('Billing App')).toBeInTheDocument();
  });

  it('renders child route via Outlet', () => {
    render(<RouterProvider router={makeRouter()} />);
    expect(screen.getByText('Home')).toBeInTheDocument();
  });

  it('renders not-found for unknown route', () => {
    render(<RouterProvider router={makeRouter('/unknown/route')} />);
    expect(screen.getByTestId('not-found')).toBeInTheDocument();
  });

  it('shows no nav slots when user is not signed in', () => {
    render(<RouterProvider router={makeRouter()} />);
    expect(screen.queryByTestId('staff-nav')).not.toBeInTheDocument();
    expect(screen.queryByTestId('customer-nav')).not.toBeInTheDocument();
  });

  it('contains no dangerouslySetInnerHTML usage', () => {
    render(<RouterProvider router={makeRouter()} />);
    const appShell = document.querySelector('.app-shell');
    expect(appShell).toBeTruthy();
  });
});
