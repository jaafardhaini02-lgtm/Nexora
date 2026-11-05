import { supabase } from './supabase'

export const APPLICATION_STATUSES = ['submitted', 'reviewed', 'shortlisted', 'accepted', 'rejected', 'withdrawn']
const COMPANY_REVIEW_STATUSES = ['approved', 'rejected']

function requireClient() {
  if (!supabase) throw new Error('Admin tools are not configured.')
}

async function requireAdmin() {
  requireClient()
  const { data: authData, error: authError } = await supabase.auth.getUser()
  if (authError || !authData?.user) {
    const error = new Error('Your session has expired. Please sign in again.')
    error.code = 'AUTH_REQUIRED'
    throw error
  }

  // Fail closed unless the existing database helper returns an explicit boolean true.
  const { data, error } = await supabase.rpc('nexora_is_admin_v1')
  if (error) {
    const unavailable = new Error('Administrator verification is unavailable. No admin data was loaded.')
    unavailable.code = 'ADMIN_CHECK_UNAVAILABLE'
    throw unavailable
  }
  if (data !== true) {
    const denied = new Error('This account does not have verified administrator access.')
    denied.code = 'ADMIN_FORBIDDEN'
    throw denied
  }
}

async function count(query) {
  const { count: total, error } = await query
  if (error) throw new Error('This count is unavailable under the current database permissions.')
  return total ?? 0
}

export async function getAdminOverview() {
  await requireAdmin()
  const expiryFilter = `expires_at.is.null,expires_at.gt.${new Date().toISOString()}`
  const queries = {
    approvedCompanies: supabase.from('companies').select('id', { count: 'exact', head: true }).eq('verification_status', 'approved'),
    publishedJobs: supabase.from('jobs').select('id,companies!inner(id)', { count: 'exact', head: true })
      .eq('status', 'published').eq('companies.verification_status', 'approved').or(expiryFilter),
    publishedCourses: supabase.from('courses').select('id', { count: 'exact', head: true }).eq('status', 'published'),
    applications: supabase.from('job_applications').select('id', { count: 'exact', head: true }),
  }
  const results = await Promise.all(Object.entries(queries).map(async ([key, query]) => {
    try { return [key, { value: await count(query) }] }
    catch (error) { return [key, { value: null, error: error.message }] }
  }))
  return Object.fromEntries(results)
}

export async function listAdminApplications() {
  await requireAdmin()
  const { data, error } = await supabase.from('job_applications')
    .select('id,job_id,applicant_id,status,applied_at')
    .order('applied_at', { ascending: false })
    .limit(50)
  if (error) throw new Error('Could not read job applications with the current administrator permissions.')
  return data ?? []
}

export async function updateAdminApplicationStatus(applicationId, status) {
  await requireAdmin()
  if (!APPLICATION_STATUSES.includes(status)) throw new Error('Unsupported application status.')
  const { data, error } = await supabase.from('job_applications')
    .update({ status })
    .eq('id', applicationId)
    .select('id,status')
    .maybeSingle()
  if (error) throw new Error('The database did not allow this application status update.')
  if (!data) throw new Error('Application not found or not available to this administrator.')
  return data
}

export async function listAdminPendingCompanies() {
  await requireAdmin()
  const { data, error } = await supabase.from('companies')
    .select('id,name,slug,description,website,logo_url,country,city,verification_status')
    .eq('verification_status', 'pending')
    .order('name')
  if (error) throw new Error('Company requests could not be read with the current administrator permissions.')
  return data ?? []
}

export async function reviewAdminCompany(companyId, status) {
  await requireAdmin()
  if (!COMPANY_REVIEW_STATUSES.includes(status)) throw new Error('Unsupported company review status.')
  const { data, error } = await supabase.from('companies')
    .update({ verification_status: status })
    .eq('id', companyId)
    .eq('verification_status', 'pending')
    .select('id,name,verification_status')
    .maybeSingle()
  if (error) throw new Error('The database did not allow this company review action.')
  if (!data) throw new Error('Company request not found or no longer pending.')
  return data
}

export async function listAdminDraftJobs() {
  await requireAdmin()
  const { data, error } = await supabase.from('jobs')
    .select('id,company_id,title,description,status,companies!inner(id,name,verification_status)')
    .eq('status', 'draft')
    .eq('companies.verification_status', 'approved')
    .order('title')
  if (error) throw new Error('Draft jobs could not be read with the current administrator permissions.')
  return data ?? []
}

export async function publishAdminJob(jobId) {
  await requireAdmin()
  const { data: eligibleJob, error: eligibilityError } = await supabase.from('jobs')
    .select('id,companies!inner(verification_status)')
    .eq('id', jobId)
    .eq('status', 'draft')
    .eq('companies.verification_status', 'approved')
    .maybeSingle()
  if (eligibilityError) throw new Error('Could not verify the draft job and company approval under current permissions.')
  if (!eligibleJob) throw new Error('This job is no longer a draft for an approved company.')

  const { data, error } = await supabase.from('jobs')
    .update({ status: 'published', published_at: new Date().toISOString() })
    .eq('id', jobId)
    .eq('status', 'draft')
    .select('id,status,published_at')
    .maybeSingle()
  if (error) throw new Error('The database did not allow this job to be published.')
  if (!data) throw new Error('Draft job not found or no longer eligible for publication.')
  return data
}
