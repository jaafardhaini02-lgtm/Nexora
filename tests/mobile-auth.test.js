import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createAuthSessionLifecycle } from '../src/utils/authLifecycle.js'
import { isPersistentAuthStorageAvailable } from '../src/utils/authStorage.js'
import { withTimeout } from '../src/utils/withTimeout.js'

function lifecycleHarness(getSession, restoreTimeoutMs) {
  const state = { session: null, loading: true, error: null, logs: [] }
  const lifecycle = createAuthSessionLifecycle({
    getSession,
    setSession: (session) => { state.session = session },
    setLoading: (loading) => { state.loading = loading },
    setInitializationError: (error) => { state.error = error },
    logger: {
      info: (...args) => state.logs.push(args),
      warn: (...args) => state.logs.push(args),
    },
    restoreTimeoutMs,
  })
  return { state, lifecycle }
}

test('auth initialization restores a saved session and resolves loading', async () => {
  const restoredSession = { user: { id: 'private-user-id' }, access_token: 'private-access-token' }
  const { state, lifecycle } = lifecycleHarness(async () => ({ data: { session: restoredSession }, error: null }))
  await lifecycle.restore()
  assert.equal(state.session, restoredSession)
  assert.equal(state.loading, false)
  assert.equal(state.error, null)
  assert.equal(JSON.stringify(state.logs).includes('private-access-token'), false)
  assert.equal(JSON.stringify(state.logs).includes('private-user-id'), false)
})

test('a newer auth-state event cannot be overwritten by stale session restoration', async () => {
  let finishRestore
  const { state, lifecycle } = lifecycleHarness(() => new Promise((resolve) => { finishRestore = resolve }))
  const restoring = lifecycle.restore()
  await Promise.resolve()
  const signedInSession = { user: { id: 'private-user-id' }, access_token: 'private-access-token' }
  lifecycle.onAuthStateChange('SIGNED_IN', signedInSession)
  finishRestore({ data: { session: null }, error: null })
  await restoring
  assert.equal(state.session, signedInSession)
  assert.equal(state.loading, false)
  assert.equal(JSON.stringify(state.logs).includes('private-access-token'), false)
  assert.equal(JSON.stringify(state.logs).includes('private-user-id'), false)
})

test('session restore errors resolve initialization without blocking a fresh login', async () => {
  const restoreError = Object.assign(new Error('private server detail'), { code: 'storage_unavailable', status: 0 })
  const { state, lifecycle } = lifecycleHarness(async () => { throw restoreError })
  await lifecycle.restore()
  assert.equal(state.loading, false)
  assert.deepEqual(state.error, { code: 'storage_unavailable', status: 0 })
  assert.equal(JSON.stringify(state.logs).includes('private server detail'), false)
})

test('a stalled session restore reaches a safe error state instead of blocking Login', async () => {
  const { state, lifecycle } = lifecycleHarness(() => new Promise(() => {}), 5)
  await lifecycle.restore()
  assert.equal(state.loading, false)
  assert.deepEqual(state.error, { code: 'AUTH_RESTORE_TIMEOUT', status: null })
})

test('stalled sign-in and account requests can return safe timeout errors', async () => {
  await assert.rejects(
    withTimeout(() => new Promise(() => {}), 5, () => Object.assign(new Error('Timed out'), { code: 'AUTH_SIGN_IN_TIMEOUT' })),
    (error) => error.code === 'AUTH_SIGN_IN_TIMEOUT',
  )
})

test('disposed auth initialization ignores late session results', async () => {
  let finishRestore
  const { state, lifecycle } = lifecycleHarness(() => new Promise((resolve) => { finishRestore = resolve }))
  const restoring = lifecycle.restore()
  await Promise.resolve()
  lifecycle.dispose()
  finishRestore({ data: { session: { access_token: 'private-access-token' } }, error: null })
  await restoring
  assert.equal(state.session, null)
  assert.equal(state.loading, true)
})

test('persistent auth storage check succeeds and handles private-mode access errors safely', () => {
  const stored = new Map()
  const storage = {
    setItem: (key, value) => stored.set(key, value),
    removeItem: (key) => stored.delete(key),
  }
  assert.equal(isPersistentAuthStorageAvailable(storage), true)
  assert.equal(stored.size, 0)
  assert.equal(isPersistentAuthStorageAvailable({ setItem() { throw new Error('denied') }, removeItem() {} }), false)
})

test('login form remains enabled after session restoration errors and reports storage limits', async () => {
  const loginSource = await readFile(new URL('../src/pages/Login.jsx', import.meta.url), 'utf8')
  const contextSource = await readFile(new URL('../src/context/AuthContext.jsx', import.meta.url), 'utf8')
  assert.match(loginSource, /disabled=\{busy \|\| googleBusy \|\| Boolean\(configurationError\)\}/)
  assert.match(loginSource, /sessionRestoreError &&/)
  assert.match(loginSource, /!authStoragePersistent &&/)
  assert.match(contextSource, /configurationError,\s*sessionRestoreError,\s*authStoragePersistent/)
  assert.doesNotMatch(contextSource, /setConfigurationError\(error\.message\)/)
  assert.match(contextSource, /ACCOUNT_RESOLUTION_TIMEOUT_MS/)
  assert.match(contextSource, /SIGN_IN_TIMEOUT_MS/)
})
