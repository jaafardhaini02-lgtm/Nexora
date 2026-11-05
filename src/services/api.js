import { getSession } from './auth'

const apiOrigin = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/$/, '')

export class ApiError extends Error {
  constructor(message, status, code) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

export async function apiRequest(path, { authenticated = false, ...options } = {}) {
  const headers = new Headers(options.headers || {})
  if (options.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json')

  if (authenticated) {
    const { data, error } = await getSession()
    if (error) throw new ApiError('Your session could not be verified. Sign in again.', 401)
    if (!data.session?.access_token) throw new ApiError('Sign in is required.', 401)
    headers.set('Authorization', `Bearer ${data.session.access_token}`)
  }

  let response
  try {
    response = await fetch(`${apiOrigin}${path}`, { ...options, headers })
  } catch {
    throw new ApiError('The Nexora API could not be reached.', 0)
  }

  const result = await response.json().catch(() => null)
  if (!response.ok) {
    throw new ApiError(result?.message || 'The request could not be completed.', response.status, result?.code)
  }
  return result
}

export function getCurrentUser() {
  return apiRequest('/api/me', { authenticated: true })
}
