import { createBrowserRouter } from 'react-router-dom';
import { AuthProvider } from '../auth/AuthContext.js';
import { AppShell } from './AppShell.js';

export const router = createBrowserRouter([
  {
    path: '/',
    element: (
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    ),
    children: [
      {
        index: true,
        element: <div data-testid="home-placeholder">Billing App</div>,
      },
      {
        path: 'sign-in',
        element: <div data-testid="sign-in-placeholder">Sign In</div>,
      },
      {
        path: '*',
        element: <div data-testid="not-found">Page not found</div>,
      },
    ],
  },
]);
