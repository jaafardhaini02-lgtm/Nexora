import { isSupabaseConfigured, supabase } from './supabase'

function getClient() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error(
      'Authentication is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY, then restart the frontend.',
    )
  }

  return supabase
}

export async function getSession() {
  return getClient().auth.getSession()
}

export function onAuthStateChange(callback) {
  return getClient().auth.onAuthStateChange(callback)
}

export async function signUp({ email, password }) {
  return getClient().auth.signUp({ email, password })
}

export async function signIn({ email, password }) {
  return getClient().auth.signInWithPassword({ email, password })
}

export async function signInWithGoogle({ redirectTo }) {
  return getClient().auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo },
  })
}

export async function signOut() {
  return getClient().auth.signOut()
}

export async function requestPasswordReset(email) {
  const redirectTo = `${window.location.origin}/reset-password`
  return getClient().auth.resetPasswordForEmail(email, { redirectTo })
}

export async function updatePassword(password) {
  return getClient().auth.updateUser({ password })
}
