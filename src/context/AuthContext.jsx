import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  getSession,
  onAuthStateChange,
  signIn as signInUser,
  signInWithGoogle as signInWithGoogleUser,
  signOut as signOutUser,
  signUp as signUpUser,
} from '../services/auth'
import { authStoragePersistent, isSupabaseConfigured } from '../services/supabase'
import { resolveCurrentAccount } from '../services/accountResolution'
import { AuthContext } from './auth-context'
import { createAuthSessionLifecycle } from '../utils/authLifecycle'
import { withTimeout } from '../utils/withTimeout'

const configurationMessage =
  'Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in my-website/.env to enable authentication.'
const ACCOUNT_RESOLUTION_TIMEOUT_MS = 20_000
const SIGN_IN_TIMEOUT_MS = 20_000

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const configurationError = isSupabaseConfigured ? '' : configurationMessage
  const [sessionRestoreError, setSessionRestoreError] = useState(null)
  const [accountResolution, setAccountResolution] = useState({ status: 'idle', account: null, error: null })
  const accountRequest = useRef(null)
  const accountGeneration = useRef(0)
  const sessionLifecycle = useRef(null)

  const resolveAccount = useCallback(async (sessionKey, force = false) => {
    if (!sessionKey) return { status: 'signed_out', account: null, error: null }
    if (!force && accountRequest.current?.sessionKey === sessionKey) return accountRequest.current.promise

    const generation = ++accountGeneration.current
    setAccountResolution({ status: 'loading', account: null, error: null })
    const promise = withTimeout(
      resolveCurrentAccount,
      ACCOUNT_RESOLUTION_TIMEOUT_MS,
      () => Object.assign(new Error('Account verification timed out. Check your connection and try again.'), { code: 'ACCOUNT_LOOKUP_TIMEOUT' }),
    )
      .then((account) => {
        const result = { status: 'ready', account, error: null }
        if (generation === accountGeneration.current) setAccountResolution(result)
        return result
      })
      .catch((error) => {
        console.warn('[Nexora auth] Account resolution failed.', {
          code: typeof error?.code === 'string' ? error.code : null,
          status: Number.isInteger(error?.status) ? error.status : null,
        })
        const result = {
          status: 'error',
          account: null,
          error: { code: error.code || 'ACCOUNT_LOOKUP_FAILED', message: error.message || 'Account identification failed.' },
        }
        if (generation === accountGeneration.current) {
          setAccountResolution(result)
          if (error.code === 'AUTH_REQUIRED') setSession(null)
        }
        return result
      })
    accountRequest.current = { sessionKey, promise }
    return promise
  }, [])

  useEffect(() => {
    if (!isSupabaseConfigured) {
      return undefined
    }

    const lifecycle = createAuthSessionLifecycle({
      getSession,
      setSession,
      setLoading,
      setInitializationError: setSessionRestoreError,
    })
    sessionLifecycle.current = lifecycle
    let subscription
    try {
      const result = onAuthStateChange(lifecycle.onAuthStateChange)
      subscription = result.data.subscription
      void lifecycle.restore()
    } catch (error) {
      lifecycle.failInitialization(error)
    }

    return () => {
      lifecycle.dispose()
      if (sessionLifecycle.current === lifecycle) sessionLifecycle.current = null
      subscription?.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (!session?.access_token) {
      accountGeneration.current += 1
      accountRequest.current = null
      return undefined
    }
    void resolveAccount(session.access_token)
    return () => { accountGeneration.current += 1 }
  }, [session?.access_token, resolveAccount])

  const refreshAccount = useCallback(() => {
    const sessionKey = accountRequest.current?.sessionKey
    return resolveAccount(sessionKey, true)
  }, [resolveAccount])

  const signIn = useCallback(async (credentials) => {
    const result = await withTimeout(
      () => signInUser(credentials),
      SIGN_IN_TIMEOUT_MS,
      () => Object.assign(new Error('Sign-in request timed out. Check your connection and try again.'), { code: 'AUTH_SIGN_IN_TIMEOUT' }),
    )
    if (!result.error && result.data?.session) {
      if (sessionLifecycle.current) sessionLifecycle.current.acceptSession(result.data.session)
      else {
        setSessionRestoreError(null)
        setSession(result.data.session)
      }
      const resolved = await resolveAccount(result.data.session.access_token)
      return { ...result, accountResolution: resolved }
    }
    return result
  }, [resolveAccount])

  const signOut = useCallback(async () => {
    accountGeneration.current += 1
    accountRequest.current = null
    if (sessionLifecycle.current) sessionLifecycle.current.acceptSession(null, 'SIGNED_OUT')
    else setSession(null)
    setAccountResolution({ status: 'signed_out', account: null, error: null })
    const result = await signOutUser()
    if (result.error) {
      const { data } = await getSession().catch(() => ({ data: { session: null } }))
      if (data?.session) setSession(data.session)
    }
    return result
  }, [])

  const value = useMemo(
    () => ({
      session,
      user: session?.user ?? null,
      loading,
      accountResolution: session ? accountResolution : { status: 'signed_out', account: null, error: null },
      refreshAccount,
      configurationError,
      sessionRestoreError,
      authStoragePersistent,
      signUp: signUpUser,
      signIn,
      signInWithGoogle: signInWithGoogleUser,
      signOut,
    }),
    [session, loading, accountResolution, refreshAccount, configurationError, sessionRestoreError, signIn, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
