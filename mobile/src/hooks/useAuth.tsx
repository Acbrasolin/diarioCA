import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { setUnauthorizedHandler } from '../services/api';
import { authService } from '../services/endpoints';
import {
  deleteAuthToken,
  getAuthToken,
  saveAuthToken,
} from '../services/storage';
import { UserProfile } from '../types';

interface AuthContextValue {
  user: UserProfile | null;
  initializing: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [initializing, setInitializing] = useState(true);

  const clearSession = useCallback(async () => {
    await deleteAuthToken();
    queryClient.clear();
    setUser(null);
  }, [queryClient]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      void clearSession();
    });
    return () => setUnauthorizedHandler(null);
  }, [clearSession]);

  useEffect(() => {
    let mounted = true;
    async function hydrate() {
      try {
        const token = await getAuthToken();
        if (!token) {
          return;
        }
        const profile = await authService.me();
        if (mounted) {
          setUser(profile);
        }
      } catch {
        await deleteAuthToken();
        if (mounted) {
          setUser(null);
        }
      } finally {
        if (mounted) {
          setInitializing(false);
        }
      }
    }
    void hydrate();
    return () => {
      mounted = false;
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const result = await authService.login(email, password);
    await saveAuthToken(result.token);
    queryClient.clear();
    setUser(result.user);
  }, [queryClient]);

  const signOut = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // Ignore logout API errors when clearing local session
    } finally {
      await clearSession();
    }
  }, [clearSession]);

  const refreshProfile = useCallback(async () => {
    const profile = await authService.me();
    setUser(profile);
  }, []);

  const value = useMemo(
    () => ({
      user,
      initializing,
      signIn,
      signOut,
      refreshProfile,
    }),
    [user, initializing, signIn, signOut, refreshProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
