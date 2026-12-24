import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { auth, isFirebaseConfigured } from '../config/firebaseConfig';

const DEMO_AUTH_KEY = '@shelter_finder:demo_admin_session';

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
  isFirebaseLive: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signInDemo: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function mapFirebaseAuthError(code?: string): string {
  switch (code) {
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Incorrect email or password. Please try again.';
    case 'auth/too-many-requests':
      return 'Too many failed attempts. Please wait a moment and try again.';
    case 'auth/network-request-failed':
      return 'No internet connection. Please check your network and try again.';
    default:
      return 'Unable to sign in right now. Please check your credentials.';
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    if (isFirebaseConfigured && auth) {
      const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
        if (firebaseUser) {
          setUser({
            email: firebaseUser.email ?? 'admin@shelterfinder.org',
            displayName: firebaseUser.displayName || firebaseUser.email || 'Shelter Admin',
            isDemo: false,
          });
        } else {
          setUser(null);
        }
        setIsLoading(false);
      });
      return unsubscribe;
    }

    AsyncStorage.getItem(DEMO_AUTH_KEY)
      .then((raw) => {
        if (raw) {
          const parsed = JSON.parse(raw) as AdminUser;
          setUser(parsed);
        }
      })
      .catch(() => {
        // Ignore corrupt session cache
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !password) {
      throw new Error('Please enter both your email and password.');
    }

    if (isFirebaseConfigured && auth) {
      try {
        await signInWithEmailAndPassword(auth, trimmedEmail, password);
      } catch (err) {
        const code = (err as { code?: string })?.code;
        throw new Error(mapFirebaseAuthError(code));
      }
      return;
    }

    // Demo Mode login check
    if (
      trimmedEmail === DEMO_ADMIN_EMAIL &&
      password.trim() === DEMO_ADMIN_PASSWORD
    ) {
      const demoUser: AdminUser = {
        email: DEMO_ADMIN_EMAIL,
        displayName: 'Demo Admin',
        isDemo: true,
      };
      await AsyncStorage.setItem(DEMO_AUTH_KEY, JSON.stringify(demoUser));
      setUser(demoUser);
      return;
    }

    throw new Error(
      `Demo Mode credentials: ${DEMO_ADMIN_EMAIL} / ${DEMO_ADMIN_PASSWORD}`
    );
  }, []);

  const signInDemo = useCallback(async () => {
    if (isFirebaseConfigured) {
      throw new Error('Demo sign-in is only available when Firebase is not configured.');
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
    if (isFirebaseConfigured && auth) {
      await firebaseSignOut(auth);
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
      isFirebaseLive: isFirebaseConfigured,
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
