export function paginateItems(items = [], page = 1, pageSize = 10) {
  if (!Array.isArray(items) || !Number.isInteger(pageSize) || pageSize < 1) return []
  const safePage = Number.isInteger(page) && page > 0 ? page : 1
  const start = (safePage - 1) * pageSize
  return items.slice(start, start + pageSize)
}
