import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const rawUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim()
const rawAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim()

function isValidHttpUrl(value: string | undefined): value is string {
  if (!value) return false
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
  } catch {
    return false
  }
}

function getConfigError(): string | null {
  if (!rawUrl && !rawAnonKey) {
    return 'Missing VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local.'
  }
  if (!rawUrl || !isValidHttpUrl(rawUrl)) {
    return 'VITE_SUPABASE_URL must be a valid https://<project-ref>.supabase.co URL.'
  }
  if (!rawAnonKey) {
    return 'Missing VITE_SUPABASE_ANON_KEY in .env.local.'
  }
  if (rawAnonKey.startsWith('sb_secret_')) {
    return 'Refused to initialize browser client with a secret key (sb_secret_...). Use your public anon/publishable key in VITE_SUPABASE_ANON_KEY.'
  }
  return null
}

export const supabaseConfigError: string | null = getConfigError()
export const isSupabaseConfigured = supabaseConfigError === null

if (supabaseConfigError) {
  console.warn(`[Supabase] ${supabaseConfigError}`)
}

/**
 * Shared Supabase client for smallbigroom-chambrette.com (Rwanda).
 *
 * Connected tables (see `supabase/schema.sql` for SQL + RLS policies):
 *   - public.profiles
 *   - public.listings
 *   - public.saved_listings
 *   - public.messages
 */
export const supabase: SupabaseClient | null =
  isSupabaseConfigured && rawUrl && rawAnonKey
    ? createClient(rawUrl, rawAnonKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
        },
      })
    : null
