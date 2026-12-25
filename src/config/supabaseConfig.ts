import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  isSupabaseConfigured,
  SUPABASE_ANON_KEY,
  SUPABASE_URL,
} from './appConfig';

let supabase: SupabaseClient | null = null;

if (isSupabaseConfigured) {
  if (Platform.OS !== 'web' && typeof globalThis.URL === 'undefined') {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { setupURLPolyfill } = require('react-native-url-polyfill') as {
        setupURLPolyfill: () => void;
      };
      setupURLPolyfill();
    } catch {
      // Hermes / RN 0.88 ships native URL support; ignore polyfill failure
    }
  }
  supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
      storage: AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  });
}

export async function getSupabaseAccessToken(): Promise<string | null> {
  if (!supabase) return null;
  const {
    data: { session },
  } = await supabase.auth.getSession();
  return session?.access_token ?? null;
}

export { supabase };
