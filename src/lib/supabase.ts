import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

let clientPromise: Promise<SupabaseClient<Database> | null> | null = null;

/**
 * Lazily loads `@supabase/supabase-js` and returns the singleton typed client
 * only when VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are configured.
 * Keeps the initial landing page bundle completely free of Supabase SDK bytes
 * until credentials are configured and auth is initialized.
 */
export function getSupabaseClient(): Promise<SupabaseClient<Database> | null> {
  if (!isSupabaseConfigured) return Promise.resolve(null);
  if (!clientPromise) {
    clientPromise = import('@supabase/supabase-js').then(({ createClient }) =>
      createClient<Database>(supabaseUrl, supabaseAnonKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
          storageKey: 'statecraft-supabase-auth',
        },
      })
    );
  }
  return clientPromise;
}
