import { useEffect, useMemo, useState } from 'react'
import {
  getSession,
  onAuthStateChange,
  signIn as signInUser,
  signInWithGoogle as signInWithGoogleUser,
  signOut as signOutUser,
  signUp as signUpUser,
} from '../services/auth'
import { isSupabaseConfigured } from '../services/supabase'
import { AuthContext } from './auth-context'

const configurationMessage =
  'Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in my-website/.env to enable authentication.'

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const [configurationError, setConfigurationError] = useState(
    isSupabaseConfigured ? '' : configurationMessage,
  )

  useEffect(() => {
    if (!isSupabaseConfigured) {
      return undefined
    }

    let active = true
    const { data } = onAuthStateChange((_event, nextSession) => {
      if (active) setSession(nextSession)
    })

    getSession()
      .then(({ data: result, error }) => {
        if (error) throw error
        if (active) setSession(result.session)
      })
      .catch((error) => {
        if (active) setConfigurationError(error.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
      data.subscription.unsubscribe()
    }
  }, [])

  const value = useMemo(
    () => ({
      session,
      user: session?.user ?? null,
      loading,
      configurationError,
      signUp: signUpUser,
      signIn: signInUser,
      signInWithGoogle: signInWithGoogleUser,
      signOut: signOutUser,
    }),
    [session, loading, configurationError],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
