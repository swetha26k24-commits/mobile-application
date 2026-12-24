import { API_BASE_URL } from '../config/appConfig';
import { getSupabaseAccessToken } from '../config/supabaseConfig';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: object;
  requireAuth?: boolean;
  timeoutMs?: number;
}

/**
 * Typed REST client talking to the Python FastAPI backend.
 * Automatically attaches Supabase Auth Bearer tokens for staff endpoints.
 */
export async function apiRequest<T>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<T> {
  if (!API_BASE_URL) {
    throw new ApiError('FastAPI backend URL is not configured (EXPO_PUBLIC_API_URL).', 0);
  }

  const { method = 'GET', body, requireAuth = false, timeoutMs = 10000 } = options;
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const token = await getSupabaseAccessToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  } else if (requireAuth) {
    throw new ApiError('Please sign in with your Supabase staff account first.', 401);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    if (response.status === 204) {
      return undefined as T;
    }

    const text = await response.text();
    let parsed: unknown = null;
    try {
      parsed = text ? JSON.parse(text) : null;
    } catch {
      parsed = null;
    }

    if (!response.ok) {
      const detail =
        (parsed as { detail?: string } | null)?.detail ||
        `Request failed (${response.status})`;
      throw new ApiError(detail, response.status);
    }

    return parsed as T;
  } finally {
    clearTimeout(timer);
  }
}
