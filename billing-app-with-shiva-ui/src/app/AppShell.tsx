import { Outlet } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.js';

export function AppShell() {
  const { user, signOut } = useAuth();

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="app-header__brand">Billing App</div>
        <nav className="app-header__nav">
          {user?.role === 'staff' && (
            <div id="staff-nav" data-testid="staff-nav">
              {/* Staff navigation — feature screens register links here */}
            </div>
          )}
          {user?.role === 'customer' && (
            <div id="customer-nav" data-testid="customer-nav">
              {/* Customer navigation — feature screens register links here */}
            </div>
          )}
        </nav>
        {user && (
          <button
            type="button"
            className="app-header__sign-out"
            data-testid="sign-out-btn"
            onClick={signOut}
          >
            Sign out
          </button>
        )}
      </header>
      <main className="app-main">
        <Outlet />
      </main>
    </div>
  );
}
