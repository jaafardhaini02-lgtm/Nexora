const expiredSessionCodes = new Set([
  'session_not_found',
  'refresh_token_not_found',
  'invalid_refresh_token',
  'invalid_jwt',
  'jwt_expired',
])

export function isMissingOrExpiredSession(error, user) {
  if (!error) return !user
  return error.status === 401
    || expiredSessionCodes.has(error.code)
}
