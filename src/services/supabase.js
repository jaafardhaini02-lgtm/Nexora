import { createClient } from '@supabase/supabase-js'
import { isPersistentAuthStorageAvailable } from '../utils/authStorage'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey)
export const authStoragePersistent = isPersistentAuthStorageAvailable()

if (isSupabaseConfigured && typeof window !== 'undefined') {
  if (authStoragePersistent) {
    console.info('[Nexora auth] Persistent browser storage is available.')
  } else {
    console.warn('[Nexora auth] Persistent browser storage is unavailable. The Supabase session may not survive a reload.')
  }
}

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: true, flowType: 'pkce' },
    })
  : null
