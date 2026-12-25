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

const SESSION_KEY = '@shelter_finder:user_session_v3';
const LOCAL_ACCOUNTS_KEY = '@shelter_finder:local_accounts_v3';

export const DEMO_USER_EMAIL = 'user@shelterfinder.org';
export const DEMO_USER_PASSWORD = 'user1234';
export const DEMO_ADMIN_EMAIL = 'admin@shelterfinder.org';
export const DEMO_ADMIN_PASSWORD = 'demo1234';

export type UserRole = 'user' | 'admin';

export interface AppUser {
  id: string;
  email: string;
  displayName: string;
  phone?: string;
  nativePlace?: string;
  role: UserRole;
  isDemo: boolean;
  createdAt: string;
}

/** Kept for backward compatibility with admin screens. */
export type AdminUser = AppUser;

interface StoredLocalAccount extends AppUser {
  passwordHash: string;
}

export interface SignUpInput {
  fullName: string;
  email: string;
  password: string;
  phone?: string;
  nativePlace?: string;
}

export interface UpdateProfileInput {
  displayName: string;
  phone?: string;
  nativePlace?: string;
}

interface AuthContextValue {
  user: AppUser | null;
  isLoading: boolean;
  isSupabaseLive: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (input: SignUpInput) => Promise<void>;
  signInDemo: (role?: UserRole) => Promise<void>;
  updateProfile: (input: UpdateProfileInput) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

/** Lightweight deterministic hash for local demo credentials (never stored raw). */
function hashLocalPassword(value: string): string {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `sf_${(hash >>> 0).toString(16)}`;
}

const BUILTIN_DEMO_ACCOUNTS: StoredLocalAccount[] = [
  {
    id: 'demo-user-01',
    email: DEMO_USER_EMAIL,
    displayName: 'Demo Member',
    phone: '',
    nativePlace: 'Chennai, Tamil Nadu',
    role: 'user',
    isDemo: true,
    createdAt: '2026-01-01T00:00:00.000Z',
    passwordHash: hashLocalPassword(DEMO_USER_PASSWORD),
  },
  {
    id: 'demo-admin-01',
    email: DEMO_ADMIN_EMAIL,
    displayName: 'Demo Admin',
    phone: '1913',
    nativePlace: 'Chennai, Tamil Nadu',
    role: 'admin',
    isDemo: true,
    createdAt: '2026-01-01T00:00:00.000Z',
    passwordHash: hashLocalPassword(DEMO_ADMIN_PASSWORD),
  },
];

function stripPassword(account: StoredLocalAccount): AppUser {
  const { passwordHash: _ignored, ...safeUser } = account;
  return safeUser;
}

async function readLocalAccounts(): Promise<StoredLocalAccount[]> {
  try {
    const raw = await AsyncStorage.getItem(LOCAL_ACCOUNTS_KEY);
    if (!raw) return [...BUILTIN_DEMO_ACCOUNTS];
    const parsed = JSON.parse(raw) as StoredLocalAccount[];
    if (!Array.isArray(parsed)) return [...BUILTIN_DEMO_ACCOUNTS];
    // Always keep built-in demo accounts available
    const existingEmails = new Set(parsed.map((a) => a.email.toLowerCase()));
    const missingDemos = BUILTIN_DEMO_ACCOUNTS.filter(
      (d) => !existingEmails.has(d.email.toLowerCase())
    );
    return [...missingDemos, ...parsed];
  } catch {
    return [...BUILTIN_DEMO_ACCOUNTS];
  }
}

async function saveLocalAccounts(accounts: StoredLocalAccount[]): Promise<void> {
  await AsyncStorage.setItem(LOCAL_ACCOUNTS_KEY, JSON.stringify(accounts));
}

function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    let mounted = true;

    if (isSupabaseConfigured && supabase) {
      supabase.auth
        .getSession()
        .then(({ data: { session } }) => {
          if (!mounted) return;
          if (session?.user) {
            setUser({
              id: session.user.id,
              email: session.user.email ?? 'member@shelterfinder.org',
              displayName:
                (session.user.user_metadata?.full_name as string | undefined) ||
                session.user.email?.split('@')[0] ||
                'Member',
              phone: (session.user.user_metadata?.phone as string | undefined) || '',
              nativePlace:
                (session.user.user_metadata?.native_place as string | undefined) || '',
              role:
                (session.user.user_metadata?.role as UserRole | undefined) === 'admin'
                  ? 'admin'
                  : 'user',
              isDemo: false,
              createdAt: session.user.created_at || new Date().toISOString(),
            });
          } else {
            setUser(null);
          }
        })
        .catch(() => {
          if (mounted) setUser(null);
        })
        .finally(() => {
          if (mounted) setIsLoading(false);
        });

      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((_event, session) => {
        if (!mounted) return;
        if (session?.user) {
          setUser({
            id: session.user.id,
            email: session.user.email ?? 'member@shelterfinder.org',
            displayName:
              (session.user.user_metadata?.full_name as string | undefined) ||
              session.user.email?.split('@')[0] ||
              'Member',
            phone: (session.user.user_metadata?.phone as string | undefined) || '',
            nativePlace:
              (session.user.user_metadata?.native_place as string | undefined) || '',
            role:
              (session.user.user_metadata?.role as UserRole | undefined) === 'admin'
                ? 'admin'
                : 'user',
            isDemo: false,
            createdAt: session.user.created_at || new Date().toISOString(),
          });
        } else {
          setUser(null);
        }
      });

      return () => {
        mounted = false;
        subscription.unsubscribe();
      };
    }

    AsyncStorage.getItem(SESSION_KEY)
      .then((raw) => {
        if (!mounted || !raw) return;
        const parsed = JSON.parse(raw) as AppUser;
        if (parsed && parsed.email && parsed.displayName) {
          setUser(parsed);
        }
      })
      .catch(() => {
        if (mounted) setUser(null);
      })
      .finally(() => {
        if (mounted) setIsLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedPassword = password.trim();

    if (!trimmedEmail || !trimmedPassword) {
      throw new Error('Please enter both your email and password.');
    }
    if (!validateEmail(trimmedEmail)) {
      throw new Error('Please enter a valid email address.');
    }

    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password: trimmedPassword,
      });
      if (error) {
        throw new Error(error.message || 'Incorrect email or password.');
      }
      return;
    }

    const accounts = await readLocalAccounts();
    const match = accounts.find((a) => a.email.toLowerCase() === trimmedEmail);
    if (!match || match.passwordHash !== hashLocalPassword(trimmedPassword)) {
      throw new Error(
        `Invalid email or password. Try demo: ${DEMO_USER_EMAIL} / ${DEMO_USER_PASSWORD}`
      );
    }

    const safeUser = stripPassword(match);
    await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(safeUser));
    setUser(safeUser);
  }, []);

  const signUp = useCallback(async (input: SignUpInput) => {
    const fullName = input.fullName.trim();
    const trimmedEmail = input.email.trim().toLowerCase();
    const trimmedPassword = input.password.trim();
    const phone = input.phone?.trim() || '';
    const nativePlace = input.nativePlace?.trim() || '';

    if (!fullName || fullName.length < 2) {
      throw new Error('Please enter your full name.');
    }
    if (!validateEmail(trimmedEmail)) {
      throw new Error('Please enter a valid email address.');
    }
    if (trimmedPassword.length < 6) {
      throw new Error('Password must be at least 6 characters.');
    }

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signUp({
        email: trimmedEmail,
        password: trimmedPassword,
        options: {
          data: {
            full_name: fullName,
            phone,
            native_place: nativePlace,
            role: 'user',
          },
        },
      });
      if (error) {
        throw new Error(error.message || 'Could not create account.');
      }
      if (!data.session) {
        throw new Error('Account created! Please check your email to confirm, then sign in.');
      }
      return;
    }

    const accounts = await readLocalAccounts();
    if (accounts.some((a) => a.email.toLowerCase() === trimmedEmail)) {
      throw new Error('An account with this email already exists. Please log in instead.');
    }

    const newAccount: StoredLocalAccount = {
      id: `local-${Date.now()}`,
      email: trimmedEmail,
      displayName: fullName,
      phone,
      nativePlace,
      role: 'user',
      isDemo: true,
      createdAt: new Date().toISOString(),
      passwordHash: hashLocalPassword(trimmedPassword),
    };

    const nextAccounts = [...accounts, newAccount];
    await saveLocalAccounts(nextAccounts);

    const safeUser = stripPassword(newAccount);
    await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(safeUser));
    setUser(safeUser);
  }, []);

  const signInDemo = useCallback(async (role: UserRole = 'user') => {
    if (isSupabaseConfigured) {
      throw new Error('Demo sign-in is only available in local offline mode.');
    }
    const accounts = await readLocalAccounts();
    const targetEmail = role === 'admin' ? DEMO_ADMIN_EMAIL : DEMO_USER_EMAIL;
    const match =
      accounts.find((a) => a.email.toLowerCase() === targetEmail) ??
      BUILTIN_DEMO_ACCOUNTS[role === 'admin' ? 1 : 0];
    const safeUser = stripPassword(match);
    await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(safeUser));
    setUser(safeUser);
  }, []);

  const updateProfile = useCallback(
    async (input: UpdateProfileInput) => {
      if (!user) return;
      const displayName = input.displayName.trim();
      const phone = input.phone?.trim() || '';
      const nativePlace = input.nativePlace?.trim() || '';

      if (!displayName || displayName.length < 2) {
        throw new Error('Please enter a valid full name.');
      }

      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.auth.updateUser({
          data: {
            full_name: displayName,
            phone,
            native_place: nativePlace,
          },
        });
        if (error) {
          throw new Error(error.message || 'Could not update profile.');
        }
        setUser((prev) => (prev ? { ...prev, displayName, phone, nativePlace } : prev));
        return;
      }

      const updatedUser: AppUser = { ...user, displayName, phone, nativePlace };
      const accounts = await readLocalAccounts();
      const nextAccounts = accounts.map((a) =>
        a.email.toLowerCase() === user.email.toLowerCase()
          ? { ...a, displayName, phone, nativePlace }
          : a
      );
      await saveLocalAccounts(nextAccounts);
      await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(updatedUser));
      setUser(updatedUser);
    },
    [user]
  );

  const signOut = useCallback(async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
      setUser(null);
      return;
    }
    await AsyncStorage.removeItem(SESSION_KEY);
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      isSupabaseLive: isSupabaseConfigured,
      signIn,
      signUp,
      signInDemo,
      updateProfile,
      signOut,
    }),
    [user, isLoading, signIn, signUp, signInDemo, updateProfile, signOut]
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
