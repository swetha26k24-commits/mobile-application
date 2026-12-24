const rawApiUrl = (process.env.EXPO_PUBLIC_API_URL ?? '').trim().replace(/\/+$/, '');
const rawSupabaseUrl = (process.env.EXPO_PUBLIC_SUPABASE_URL ?? '').trim();
const rawSupabaseAnonKey = (process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '').trim();

const isPlaceholder = (value: string): boolean => {
  const v = value.toLowerCase();
  return (
    v.length === 0 ||
    v.includes('your-project') ||
    v.includes('your_supabase') ||
    v.includes('your-api') ||
    v === 'changeme'
  );
};

/** FastAPI REST API base URL (e.g. https://shelter-api.onrender.com or http://10.0.2.2:8000) */
export const API_BASE_URL = isPlaceholder(rawApiUrl) ? '' : rawApiUrl;
export const isApiConfigured = API_BASE_URL.length > 0;

/** Supabase Auth client configuration */
export const SUPABASE_URL = rawSupabaseUrl;
export const SUPABASE_ANON_KEY = rawSupabaseAnonKey;
export const isSupabaseConfigured =
  !isPlaceholder(rawSupabaseUrl) && !isPlaceholder(rawSupabaseAnonKey);

export const isCloudLive = isApiConfigured && isSupabaseConfigured;
