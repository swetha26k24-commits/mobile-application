import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { isSupabaseConfigured } from '../config/appConfig';
import { supabase } from '../config/supabaseConfig';

const DEMO_AUTH_KEY = '@shelter_finder:demo_admin_session_v2';

export const DEMO_ADMIN_EMAIL = 'admin@shelterfinder.org';
export const DEMO_ADMIN_PASSWORD = 'demo1234';

export interface AdminUser {
  email: string;
  displayName: string;
  isDemo: boolean;
}

interface AuthContextValue {
  user: AdminUser | null;
  isLoading: boolean;
  isSupabaseLive: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signInDemo: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    if (isSupabaseConfigured && supabase) {
      supabase.auth
        .getSession()
        .then(({ data: { session } }) => {
          if (session?.user) {
            setUser({
              email: session.user.email ?? 'admin@shelterfinder.org',
              displayName:
                (session.user.user_metadata?.full_name as string | undefined) ||
                session.user.email ||
                'Shelter Staff',
              isDemo: false,
            });
          } else {
            setUser(null);
          }
        })
        .finally(() => setIsLoading(false));

      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((_event, session) => {
        if (session?.user) {
          setUser({
            email: session.user.email ?? 'admin@shelterfinder.org',
            displayName:
              (session.user.user_metadata?.full_name as string | undefined) ||
              session.user.email ||
              'Shelter Staff',
            isDemo: false,
          });
        } else {
          setUser(null);
        }
      });

      return () => subscription.unsubscribe();
    }

    AsyncStorage.getItem(DEMO_AUTH_KEY)
      .then((raw) => {
        if (raw) setUser(JSON.parse(raw) as AdminUser);
      })
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !password) {
      throw new Error('Please enter both your email and password.');
    }

    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });
      if (error) {
        throw new Error(error.message || 'Incorrect email or password.');
      }
      return;
    }

    if (trimmedEmail === DEMO_ADMIN_EMAIL && password.trim() === DEMO_ADMIN_PASSWORD) {
      const demoUser: AdminUser = {
        email: DEMO_ADMIN_EMAIL,
        displayName: 'Demo Admin',
        isDemo: true,
      };
      await AsyncStorage.setItem(DEMO_AUTH_KEY, JSON.stringify(demoUser));
      setUser(demoUser);
      return;
    }

    throw new Error(`Demo Mode credentials: ${DEMO_ADMIN_EMAIL} / ${DEMO_ADMIN_PASSWORD}`);
  }, []);

  const signInDemo = useCallback(async () => {
    if (isSupabaseConfigured) {
      throw new Error('Demo sign-in is only available when Supabase Auth is not configured.');
    }
    const demoUser: AdminUser = {
      email: DEMO_ADMIN_EMAIL,
      displayName: 'Demo Admin',
      isDemo: true,
    };
    await AsyncStorage.setItem(DEMO_AUTH_KEY, JSON.stringify(demoUser));
    setUser(demoUser);
  }, []);

  const signOut = useCallback(async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
      setUser(null);
      return;
    }
    await AsyncStorage.removeItem(DEMO_AUTH_KEY);
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      isSupabaseLive: isSupabaseConfigured,
      signIn,
      signInDemo,
      signOut,
    }),
    [user, isLoading, signIn, signInDemo, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
