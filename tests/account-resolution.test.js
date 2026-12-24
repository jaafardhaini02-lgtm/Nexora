import test from 'node:test'
import assert from 'node:assert/strict'
import { classifyAccount, dashboardPathForAccount, resolveCurrentAccount, safePostLoginPath } from '../src/services/accountResolution.js'

function appUser(role = 'user') {
  return { id: 42, auth_id: 'auth-uuid', role, name: 'Test Account', email: 'test@example.test' }
}

test('account classification keeps regular and student role data distinct', () => {
  assert.equal(classifyAccount({ appUser: appUser(), roles: [{ name: 'user' }], companies: [] }).accountType, 'user')
  const student = classifyAccount({ appUser: appUser(), roles: [{ name: 'student' }], companies: [] })
  assert.equal(student.accountType, 'student')
  assert.deepEqual(student.roleNames, ['student'])
})

test('company ownership selects company workspace and preserves verification state', () => {
  const company = { id: 'company-1', name: 'Pending Co', verification_status: 'pending' }
  const account = classifyAccount({ appUser: appUser(), roles: [{ name: 'user' }], companies: [company] })
  assert.equal(account.accountType, 'company')
  assert.deepEqual(account.accountTypes, ['user', 'company'])
  assert.equal(account.companies[0].verification_status, 'pending')
  assert.equal(dashboardPathForAccount(account), '/company-dashboard')
})

test('admin routing requires matching legacy and normalized role plus the existing admin check', () => {
  assert.equal(classifyAccount({ appUser: appUser('admin'), roles: [{ name: 'admin' }], companies: [], adminCheck: true }).accountType, 'admin')
  assert.throws(
    () => classifyAccount({ appUser: appUser('admin'), roles: [], companies: [], adminCheck: true }),
    (error) => error.code === 'ACCOUNT_ROLE_CONFLICT',
  )
  assert.throws(
    () => classifyAccount({ appUser: appUser('admin'), roles: [{ name: 'admin' }], companies: [], adminCheck: false }),
    (error) => error.code === 'ADMIN_ACCESS_UNVERIFIED',
  )
})

test('unsupported roles and a company role without an owned company fail closed', () => {
  assert.throws(
    () => classifyAccount({ appUser: appUser(), roles: [{ name: 'instructor' }], companies: [] }),
    (error) => error.code === 'ACCOUNT_ROLE_UNSUPPORTED',
  )
  assert.throws(
    () => classifyAccount({ appUser: appUser(), roles: [{ name: 'company' }], companies: [] }),
    (error) => error.code === 'COMPANY_RECORD_MISSING',
  )
})

test('post-login routing preserves safe return paths and rejects admin return for non-admin accounts', () => {
  const user = { accountType: 'user' }
  assert.equal(safePostLoginPath(user, '/jobs?keyword=designer'), '/jobs?keyword=designer')
  assert.equal(safePostLoginPath(user, '//outside.example'), '/profile')
  assert.equal(safePostLoginPath(user, '/admin-dashboard'), '/profile')
  assert.equal(safePostLoginPath({ accountType: 'admin' }, null), '/admin-dashboard')
})

function mockClient({ user = appUser(), roles = [], companies = [], profile = null, errors = {}, authError = null, rpcError = null } = {}) {
  const calls = []
  const rpcCalls = []
  const client = {
    calls,
    rpcCalls,
    auth: { getUser: async () => ({ data: { user: authError ? null : { id: 'auth-uuid' } }, error: authError }) },
    from(table) {
      const query = { table, filters: [], action: 'select', payload: null }
      calls.push(query)
      const builder = {
        select() { return this },
        eq(column, value) { query.filters.push(['eq', column, value]); return this },
        in(column, value) { query.filters.push(['in', column, value]); return this },
        maybeSingle() { return Promise.resolve({ data: table === 'users' ? user : table === 'profiles' ? profile : null, error: errors[table] || null }) },
        then(resolve, reject) {
          const data = table === 'user_roles' ? roles.map(({ id }) => ({ role_id: id }))
            : table === 'roles' ? roles.map(({ id, name }) => ({ id, name }))
              : table === 'companies' ? companies : []
          return Promise.resolve({ data, error: errors[table] || null }).then(resolve, reject)
        },
      }
      return builder
    },
    rpc: async (name) => { rpcCalls.push(name); return { data: !rpcError, error: rpcError } },
  }
  return client
}

test('admin role mismatch reports only the disagreeing role sources and fails before admin RPC', async () => {
  const client = mockClient({ user: appUser('admin'), roles: [{ id: 7, name: 'user' }] })
  const warnings = []
  const originalWarn = console.warn
  console.warn = (...args) => warnings.push(args)
  try {
    await assert.rejects(
      resolveCurrentAccount(client),
      (error) => error.code === 'ACCOUNT_ROLE_CONFLICT' && error.message === 'Account roles do not agree. Privileged access was not loaded.',
    )
  } finally {
    console.warn = originalWarn
  }

  assert.equal(client.rpcCalls.length, 0)
  assert.equal(client.calls.some((call) => call.table === 'companies' || call.table === 'profiles'), false)
  assert.equal(warnings.length, 1)
  assert.deepEqual(warnings[0][1], {
    sources: ['public.users.role', 'public.user_roles -> public.roles.name'],
    legacyRole: 'admin',
    normalizedRoles: ['user'],
    reason: 'admin-role-presence-mismatch',
  })
  assert.equal(JSON.stringify(warnings).includes('auth-uuid'), false)
  assert.equal(JSON.stringify(warnings).includes('test@example.test'), false)
})

test('normalized admin without a matching legacy admin role also fails closed', () => {
  const originalWarn = console.warn
  console.warn = () => {}
  try {
    assert.throws(
      () => classifyAccount({ appUser: appUser('user'), roles: [{ name: 'admin' }], companies: [], adminCheck: true }),
      (error) => error.code === 'ACCOUNT_ROLE_CONFLICT',
    )
  } finally {
    console.warn = originalWarn
  }
})

test('resolver joins roles through bigint public.users.id, not the Auth UUID', async () => {
  const client = mockClient({ roles: [{ id: 7, name: 'student' }] })
  const account = await resolveCurrentAccount(client)
  assert.equal(account.authUserId, 'auth-uuid')
  assert.equal(account.accountType, 'student')
  const usersQuery = client.calls.find((call) => call.table === 'users')
  const assignmentQuery = client.calls.find((call) => call.table === 'user_roles')
  assert.deepEqual(usersQuery.filters, [['eq', 'auth_id', 'auth-uuid']])
  assert.deepEqual(assignmentQuery.filters, [['eq', 'user_id', 42]])
})

test('resolver fails closed for missing account rows and role query errors', async () => {
  await assert.rejects(resolveCurrentAccount(mockClient({ user: null })), (error) => error.code === 'ACCOUNT_RECORD_MISSING')
  await assert.rejects(resolveCurrentAccount(mockClient({ errors: { user_roles: { message: 'denied' } } })), (error) => error.code === 'ACCOUNT_LOOKUP_FAILED')
  await assert.rejects(resolveCurrentAccount(mockClient({ authError: { status: 401 } })), (error) => error.code === 'AUTH_REQUIRED')
  await assert.rejects(resolveCurrentAccount(mockClient({ user: appUser('admin'), roles: [{ id: 7, name: 'admin' }], rpcError: { code: 'denied' } })), (error) => error.code === 'ADMIN_ACCESS_UNVERIFIED')
})
