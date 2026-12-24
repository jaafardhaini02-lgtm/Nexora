export function withTimeout(operation, timeoutMs, createError) {
  let timeoutId
  const timedOut = new Promise((_, reject) => {
    timeoutId = setTimeout(() => reject(createError()), timeoutMs)
  })
  return Promise.race([Promise.resolve().then(operation), timedOut]).finally(() => clearTimeout(timeoutId))
}
