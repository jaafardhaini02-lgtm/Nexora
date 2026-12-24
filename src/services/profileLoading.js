export const PROFILE_LOAD_TIMEOUT_MS = 12_000

export function loadOwnProfile(getProfile, timeoutMs = PROFILE_LOAD_TIMEOUT_MS) {
  let timeoutId
  const timeout = new Promise((_, reject) => {
    timeoutId = setTimeout(() => {
      const error = new Error('Profile request timed out. Please retry.')
      error.code = 'PROFILE_LOAD_TIMEOUT'
      reject(error)
    }, timeoutMs)
  })

  return Promise.race([Promise.resolve().then(getProfile), timeout]).finally(() => {
    clearTimeout(timeoutId)
  })
}
