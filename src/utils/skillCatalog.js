export function filterSkillOptions(options = [], query = '', language = 'en') {
  const normalizedQuery = String(query).trim().toLocaleLowerCase(language)
  if (!normalizedQuery) return options
  return options.filter((skill) => `${skill.name || ''} ${skill.category || ''}`.toLocaleLowerCase(language).includes(normalizedQuery))
}

export function groupSkillOptions(options = [], uncategorizedLabel = 'Other') {
  const groups = new Map()
  for (const skill of options) {
    const category = skill.category?.trim() || uncategorizedLabel
    if (!groups.has(category)) groups.set(category, [])
    groups.get(category).push(skill)
  }
  return [...groups.entries()]
}
