import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createApiClient, type ApiClient } from '../lib/api-client.js';

export type UserRole = 'staff' | 'customer';

export type AuthUser = {
  id: string;
  email: string;
  role: UserRole;
};

type AuthContextValue = {
  user: AuthUser | null;
  apiClient: ApiClient;
  signIn: (token: string, user: AuthUser) => void;
  signOut: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const [user, setUser] = useState<AuthUser | null>(null);
  const tokenRef = useRef<string | null>(null);

  const signOut = useCallback(() => {
    tokenRef.current = null;
    setUser(null);
    navigate('/sign-in', { replace: true });
  }, [navigate]);

  const apiClient = useMemo(
    () =>
      createApiClient({
        getToken: () => tokenRef.current,
        onUnauthorized: signOut,
      }),
    [signOut],
  );

  const signIn = useCallback((token: string, newUser: AuthUser) => {
    tokenRef.current = token;
    setUser(newUser);
  }, []);

  return (
    <AuthContext.Provider value={{ user, apiClient, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
