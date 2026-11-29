import { createClient } from '@supabase/supabase-js';

const rawSupabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim() ?? '';
const supabaseUrl = rawSupabaseUrl.replace(/\/rest\/v1\/?$/i, '').replace(/\/+$/, '');
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ?? '';

const API_TIMEOUT_MS = 6000;
const STORAGE_TIMEOUT_MS = 20000;

function getRequestUrl(input: RequestInfo | URL): string {
  if (typeof input === 'string') return input;
  if (input instanceof URL) return input.href;
  return input.url;
}

function fetchWithTimeout(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  if (typeof AbortSignal === 'undefined' || !('timeout' in AbortSignal)) {
    return fetch(input, init);
  }

  const url = getRequestUrl(input);
  const timeoutMs = url.includes('/storage/v1/') ? STORAGE_TIMEOUT_MS : API_TIMEOUT_MS;
  const timeoutSignal = AbortSignal.timeout(timeoutMs);

  let signal: AbortSignal = timeoutSignal;
  if (init?.signal) {
    signal =
      'any' in AbortSignal && typeof AbortSignal.any === 'function'
        ? AbortSignal.any([init.signal, timeoutSignal])
        : init.signal;
  }

  return fetch(input, { ...init, signal });
}

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
      },
      global: {
        fetch: fetchWithTimeout,
      },
    })
  : null;
