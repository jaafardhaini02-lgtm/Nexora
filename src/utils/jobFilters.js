function companyOf(job) {
  return Array.isArray(job.companies) ? job.companies[0] : job.companies
}

export function jobLocationOf(job) {
  return [job.city, job.country].filter(Boolean).join(', ')
}

export function filterPublicJobs(jobs, { keyword = '', location = '' } = {}) {
  const normalizedKeyword = keyword.trim().toLocaleLowerCase()
  const normalizedLocation = location.trim().toLocaleLowerCase()

  return jobs.filter((job) => {
    const company = companyOf(job)
    const jobLocation = jobLocationOf(job)
    const keywordMatch = !normalizedKeyword || [job.title, job.description, jobLocation, company?.name]
      .some((value) => String(value ?? '').toLocaleLowerCase().includes(normalizedKeyword))
    const locationMatch = !normalizedLocation || jobLocation
      .toLocaleLowerCase().includes(normalizedLocation)
    return keywordMatch && locationMatch
  })
}
