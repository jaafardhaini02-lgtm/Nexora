const PROFILE_FIELDS = 'id,display_name,avatar_url,bio,country,city,preferred_language,created_at,updated_at'

export class AccountResolutionError extends Error {
  constructor(code, message) {
    super(message)
    this.name = 'AccountResolutionError'
    this.code = code
  }
}

function fail(code, message) {
  throw new AccountResolutionError(code, message)
}

function normaliseRole(role) {
  return typeof role === 'string' ? role.trim().toLowerCase() : ''
}

function assertQuery(data, error, message) {
  if (error) fail('ACCOUNT_LOOKUP_FAILED', message)
  return data
}

function reportRoleSourceMismatch({ legacyRole, roleNames, reason }) {
  console.warn('[Nexora auth] Account role sources disagree.', {
    sources: ['public.users.role', 'public.user_roles -> public.roles.name'],
    legacyRole: legacyRole || null,
    normalizedRoles: roleNames,
    reason,
  })
}

function validateRoleSources(appUser, roles) {
  const legacyRole = normaliseRole(appUser?.role)
  const roleNames = [...new Set((roles ?? []).map((role) => normaliseRole(role.name)).filter(Boolean))]
  const legacyAdmin = legacyRole === 'admin'
  const assignedAdmin = roleNames.includes('admin')

  if (legacyAdmin !== assignedAdmin) {
    reportRoleSourceMismatch({ legacyRole, roleNames, reason: 'admin-role-presence-mismatch' })
    fail('ACCOUNT_ROLE_CONFLICT', 'Account roles do not agree. Privileged access was not loaded.')
  }

  if (legacyRole && legacyRole !== 'user' && !roleNames.includes(legacyRole)) {
    reportRoleSourceMismatch({ legacyRole, roleNames, reason: 'legacy-role-not-assigned' })
    fail('ACCOUNT_ROLE_CONFLICT', 'Account roles do not agree. Account access could not be resolved.')
  }

  const unsupportedRoles = roleNames.filter((role) => !['user', 'admin', 'student', 'company'].includes(role))
  if (unsupportedRoles.length) {
    fail('ACCOUNT_ROLE_UNSUPPORTED', 'This account has a role without a supported Nexora dashboard.')
  }

  return { legacyRole, roleNames, legacyAdmin }
}

export function classifyAccount({ appUser, roles, companies, adminCheck }) {
  const { legacyRole, roleNames, legacyAdmin } = validateRoleSources(appUser, roles)

  if (legacyAdmin) {
    if (adminCheck !== true) {
      fail('ADMIN_ACCESS_UNVERIFIED', 'Administrator access could not be verified. No administrator data was loaded.')
    }
    const accountTypes = ['admin']
    if ((companies ?? []).length > 0) accountTypes.push('company')
    return { accountType: 'admin', accountTypes, roleNames, appUser, companies, profile: null }
  }

  const hasStudentRole = roleNames.includes('student') || legacyRole === 'student'
  const accountTypes = []
  if (hasStudentRole) accountTypes.push('student')
  else if (legacyRole === 'user' || roleNames.includes('user')) accountTypes.push('user')

  if ((companies ?? []).length > 0) accountTypes.push('company')
  else if (roleNames.includes('company') || legacyRole === 'company') {
    fail('COMPANY_RECORD_MISSING', 'The company role is present, but no owned company record could be verified.')
  }

  if (!accountTypes.length) {
    fail('ACCOUNT_ROLE_UNSUPPORTED', 'This account has no supported Nexora account type.')
  }

  // Company ownership is an independent, verified relationship. Preserve all
  // roles in accountTypes; use the company workspace when the account owns one.
  const accountType = accountTypes.includes('company')
    ? 'company'
    : accountTypes.includes('student') ? 'student' : 'user'

  return { accountType, accountTypes, roleNames, appUser, companies, profile: null }
}

export async function resolveCurrentAccount(client) {
  if (!client) {
    const module = await import('./supabase.js')
    client = module.supabase
  }
  if (!client) fail('ACCOUNT_LOOKUP_FAILED', 'Account data is not configured.')

  const { data: authData, error: authError } = await client.auth.getUser()
  if (authError) {
    if (authError.status === 401 || authError.code === 'invalid_jwt') {
      fail('AUTH_REQUIRED', 'Your session has expired. Sign in again to continue.')
    }
    fail('ACCOUNT_LOOKUP_FAILED', 'Your session could not be verified.')
  }
  const authUser = assertQuery(authData?.user, authError, 'Your session could not be verified.')
  if (!authUser?.id) fail('AUTH_REQUIRED', 'Sign in to load your account.')

  const { data: appUser, error: userError } = await client.from('users')
    .select('id,auth_id,role,name,email,created_at')
    .eq('auth_id', authUser.id)
    .maybeSingle()
  assertQuery(appUser, userError, 'Your Nexora account record could not be loaded.')
  if (!appUser) fail('ACCOUNT_RECORD_MISSING', 'Your login succeeded, but no Nexora account record is linked to it.')

  const { data: assignments, error: assignmentsError } = await client.from('user_roles')
    .select('role_id')
    .eq('user_id', appUser.id)
  assertQuery(assignments, assignmentsError, 'Your account roles could not be loaded.')

  const roleIds = [...new Set((assignments ?? []).map((assignment) => assignment.role_id))]
  let roles = []
  if (roleIds.length) {
    const { data, error } = await client.from('roles').select('id,name').in('id', roleIds)
    roles = assertQuery(data, error, 'Your account roles could not be loaded.') ?? []
    if (roles.length !== roleIds.length) {
      fail('ACCOUNT_ROLE_CONFLICT', 'One or more assigned account roles could not be verified.')
    }
  }

  // Check role-source consistency before company/profile reads or the admin RPC.
  validateRoleSources(appUser, roles)

  const { data: companies, error: companiesError } = await client.from('companies')
    .select('id,name,verification_status')
    .eq('owner_id', authUser.id)
  assertQuery(companies, companiesError, 'Company ownership could not be verified.')

  const { data: profile, error: profileError } = await client.from('profiles')
    .select(PROFILE_FIELDS)
    .eq('id', authUser.id)
    .maybeSingle()
  assertQuery(profile, profileError, 'Your profile could not be loaded.')

  let adminCheck = false
  if (normaliseRole(appUser.role) === 'admin' || roles.some((role) => normaliseRole(role.name) === 'admin')) {
    const { data, error } = await client.rpc('nexora_is_admin_v1')
    if (error) fail('ADMIN_ACCESS_UNVERIFIED', 'Administrator access could not be verified. No administrator data was loaded.')
    adminCheck = data
  }

  const resolved = classifyAccount({ appUser, roles, companies: companies ?? [], adminCheck })
  return { ...resolved, profile: profile ?? null, authUserId: authUser.id }
}

export function dashboardPathForAccount(account) {
  if (account?.accountType === 'admin') return '/admin-dashboard'
  if (account?.accountType === 'company') return '/company-dashboard'
  if (account?.accountType === 'student' || account?.accountType === 'user') return '/profile'
  return null
}

export function safePostLoginPath(account, returnTo) {
  const fallback = dashboardPathForAccount(account)
  if (!fallback) return null
  if (typeof returnTo !== 'string' || !returnTo.startsWith('/') || returnTo.startsWith('//')) return fallback
  const path = returnTo.split(/[?#]/, 1)[0]
  if (path === '/login' || (path === '/admin-dashboard' && account.accountType !== 'admin')) return fallback
  return returnTo
}
