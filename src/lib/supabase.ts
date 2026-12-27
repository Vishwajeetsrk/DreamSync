import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || '';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

// Browser/public anon client (strictly subject to RLS). Lazy-safe when env missing during build.
export const supabase: SupabaseClient = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : (null as unknown as SupabaseClient);

/**
 * Server-only privileged Supabase client (service_role).
 * MUST ONLY be called inside server routes/actions after verifying caller identity and DB role.
 * Never import this in client components.
 */
export function getSupabaseAdmin(): SupabaseClient | null {
  if (typeof window !== 'undefined') {
    throw new Error('getSupabaseAdmin() must never be called in the browser.');
  }
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || '';
  if (!supabaseUrl || !serviceKey) {
    return null;
  }
  return createClient(supabaseUrl, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

export async function pingSupabase(): Promise<{
  ok: boolean;
  configured: boolean;
  latencyMs: number;
  error?: string;
}> {
  const admin = getSupabaseAdmin();
  if (!admin) {
    return {
      ok: false,
      configured: false,
      latencyMs: 0,
      error: 'NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY not configured',
    };
  }
  const start = Date.now();
  try {
    const { error } = await admin.from('profiles').select('uid', { count: 'exact', head: true });
    if (error && !error.message.includes('does not exist') && error.code !== 'PGRST116') {
      return { ok: false, configured: true, latencyMs: Date.now() - start, error: error.message };
    }
    return { ok: true, configured: true, latencyMs: Date.now() - start };
  } catch (err: unknown) {
    return {
      ok: false,
      configured: true,
      latencyMs: Date.now() - start,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}
