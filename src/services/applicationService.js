const APPLICATION_FIELDS = 'id,job_id,applicant_id,cover_letter,resume_url,status,applied_at,updated_at,jobs(title,companies(name))'
export const COMPANY_REVIEW_STATUSES = Object.freeze(['reviewed', 'shortlisted', 'accepted', 'rejected'])

function authRequiredError() {
  const error = new Error('Sign in to manage your applications.')
  error.code = 'AUTH_REQUIRED'
  return error
}

function isInvalidAuthSession(error) {
  return error?.name === 'AuthSessionMissingError'
    || (error?.name === 'AuthApiError' && (error.status === 401 || error.code === 'invalid_jwt'))
}

export function isAuthRequiredError(error) {
  return error?.code === 'AUTH_REQUIRED'
}

export function createApplicationsService(client, getPublicJobById) {
  function requireClient() {
    if (!client) throw new Error('Applications are not configured yet.')
  }

  async function currentUserId() {
    requireClient()
    const { data, error } = await client.auth.getUser()
    if (error) {
      if (isInvalidAuthSession(error)) throw authRequiredError()
      throw new Error('Could not verify your session. Please try again.')
    }
    if (!data?.user) throw authRequiredError()
    return data.user.id
  }

  async function ownedCompanyJobIds(companyId, userId) {
    const { data: company, error: companyError } = await client.from('companies').select('id')
      .eq('id', companyId).eq('owner_id', userId).maybeSingle()
    if (companyError) throw new Error('Could not verify company ownership.')
    if (!company) throw new Error('Company not found or you do not have permission to review its applications.')
    const { data: jobs, error: jobsError } = await client.from('jobs').select('id').eq('company_id', companyId)
    if (jobsError) throw new Error('Could not load applications for this company.')
    return (jobs ?? []).map((job) => job.id)
  }

  return {
    async getMyApplications() {
      const applicantId = await currentUserId()
      const { data, error } = await client.from('job_applications').select(APPLICATION_FIELDS)
        .eq('applicant_id', applicantId).order('applied_at', { ascending: false })
      if (error) throw new Error('Could not load your applications. Please try again.')
      return data ?? []
    },
    async getMyApplicationForJob(jobId) {
      const applicantId = await currentUserId()
      const { data, error } = await client.from('job_applications').select(APPLICATION_FIELDS)
        .eq('job_id', jobId).eq('applicant_id', applicantId).maybeSingle()
      if (error) throw new Error('Could not check your application. Please try again.')
      return data
    },
    async submitApplication({ jobId, coverLetter }) {
      const eligibleJob = await getPublicJobById(jobId)
      if (!eligibleJob) throw new Error('This job is not currently open for applications.')
      const applicantId = await currentUserId()
      const { data, error } = await client.from('job_applications').insert({
        job_id: jobId, applicant_id: applicantId, cover_letter: coverLetter.trim() || null,
        resume_url: null, status: 'submitted',
      }).select(APPLICATION_FIELDS).single()
      if (error?.code === '23505') throw new Error('You have already applied for this job.')
      if (error) throw new Error('Could not submit your application. Please try again.')
      return data
    },
    async withdrawApplication(applicationId) {
      const applicantId = await currentUserId()
      const { data, error } = await client.from('job_applications').update({ status: 'withdrawn' })
        .eq('id', applicationId).eq('applicant_id', applicantId).neq('status', 'withdrawn')
        .select(APPLICATION_FIELDS).maybeSingle()
      if (error) throw new Error('Could not withdraw this application. It may no longer be eligible for withdrawal.')
      if (!data) throw new Error('This application could not be found or has already been withdrawn.')
      return data
    },
    async getCompanyApplications(companyId) {
      const userId = await currentUserId()
      const jobIds = await ownedCompanyJobIds(companyId, userId)
      if (!jobIds.length) return []
      const { data, error } = await client.from('job_applications')
        .select('id,job_id,applicant_id,cover_letter,status,applied_at').in('job_id', jobIds)
        .order('applied_at', { ascending: false })
      if (error) throw new Error('Could not load company applications under the current permissions.')
      return data ?? []
    },
    async updateCompanyApplicationStatus({ companyId, applicationId, status }) {
      if (!COMPANY_REVIEW_STATUSES.includes(status)) throw new Error('Unsupported company review status.')
      const userId = await currentUserId()
      const jobIds = await ownedCompanyJobIds(companyId, userId)
      if (!jobIds.length) throw new Error('This company has no jobs available for application review.')
      const { data, error } = await client.from('job_applications').update({ status })
        .eq('id', applicationId).in('job_id', jobIds).neq('status', 'withdrawn')
        .select('id,job_id,status').maybeSingle()
      if (error) throw new Error('The database did not allow this application review update.')
      if (!data) throw new Error('Application not found or unavailable to this company.')
      return data
    },
  }
}
