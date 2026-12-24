import { withTimeout } from './withTimeout.js'

function safeAuthError(error) {
  return {
    code: typeof error?.code === 'string' ? error.code : null,
    status: Number.isInteger(error?.status) ? error.status : null,
  }
}

export function createAuthSessionLifecycle({ getSession, setSession, setLoading, setInitializationError, logger = console, restoreTimeoutMs = 15_000 }) {
  let active = true
  let authEventVersion = 0

  function acceptSession(nextSession, event = 'SIGNED_IN') {
    authEventVersion += 1
    if (!active) return
    logger.info('[Nexora auth] Auth state changed.', { event, hasSession: Boolean(nextSession) })
    setSession(nextSession)
    setInitializationError(null)
    setLoading(false)
  }

  function onAuthStateChange(event, nextSession) {
    acceptSession(nextSession, event)
  }

  function failInitialization(error) {
    if (!active) return
    const diagnostic = safeAuthError(error)
    logger.warn('[Nexora auth] Session initialization failed.', diagnostic)
    setInitializationError(diagnostic)
    setLoading(false)
  }

  async function restore() {
    const versionAtStart = authEventVersion
    try {
      const { data, error } = await withTimeout(getSession, restoreTimeoutMs, () => Object.assign(new Error('Session restoration timed out.'), { code: 'AUTH_RESTORE_TIMEOUT' }))
      if (error) throw error
      if (active && versionAtStart === authEventVersion) {
        const restoredSession = data?.session ?? null
        logger.info('[Nexora auth] Session restoration completed.', { hasSession: Boolean(restoredSession) })
        setSession(restoredSession)
        setInitializationError(null)
      }
    } catch (error) {
      if (active && versionAtStart === authEventVersion) failInitialization(error)
    } finally {
      if (active) setLoading(false)
    }
  }

  return {
    onAuthStateChange,
    acceptSession,
    restore,
    failInitialization,
    dispose() { active = false },
  }
}
