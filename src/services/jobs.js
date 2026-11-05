import { isSupabaseConfigured, supabase } from './supabase'
export { filterPublicJobs } from '../utils/jobFilters'

// Keep the public read limited to fields used by job cards/details and filters.
// These fields were previously accepted by the live zero-row schema probe.
const PUBLIC_JOB_SELECT = [
  'id',
  'company_id',
  'title',
  'description',
  'employment_type',
  'workplace_type',
  'application_url',
  'published_at',
  'expires_at',
  'city',
  'country',
  'companies!inner(id,name,logo_url,verification_status)',
].join(',')
const PUBLIC_COMPANY_STATUSES = ['approved']

function requireSupabase() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Job listings are not configured yet.')
  }
}

function applyPublicVisibility(query) {
  return query
    .eq('status', 'published')
    .in('companies.verification_status', PUBLIC_COMPANY_STATUSES)
    .or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`)
}

async function currentUserId() {
  const { data, error } = await supabase.auth.getUser()
  if (error || !data?.user) {
    const authError = new Error('Your session has expired. Please sign in again.')
    authError.code = 'AUTH_REQUIRED'
    throw authError
  }
  return data.user.id
}

export async function listCompanyJobs(companyId) {
  requireSupabase()
  const userId = await currentUserId()
  const { data: company, error: companyError } = await supabase.from('companies')
    .select('id').eq('id', companyId).eq('owner_id', userId).maybeSingle()
  if (companyError) throw new Error('Could not verify company ownership.')
  if (!company) throw new Error('Company not found or you do not have permission to manage it.')

  const { data, error } = await supabase.from('jobs')
    .select('id,company_id,title,description,status')
    .eq('company_id', companyId)
    .order('title')
  if (error) throw new Error('Could not load company jobs. Please try again.')
  return data ?? []
}

export async function createDraftJob(companyId, values) {
  requireSupabase()
  const userId = await currentUserId()
  const { data: company, error: companyError } = await supabase.from('companies')
    .select('id').eq('id', companyId).eq('owner_id', userId).maybeSingle()
  if (companyError) throw new Error('Could not verify company ownership.')
  if (!company) throw new Error('Company not found or you do not have permission to manage it.')
  const title = String(values.title ?? '').trim()
  if (!title) throw new Error('A job title is required.')

  const job = {
    company_id: companyId,
    title,
    status: 'draft',
  }
  const description = String(values.description ?? '').trim()
  if (description) job.description = description
  const { error } = await supabase.from('jobs').insert(job)
  if (error) throw new Error('Could not create the draft. Check the required fields and your company permissions.')
}

export async function updateDraftJob(companyId, jobId, values) {
  requireSupabase()
  await currentUserId()
  const title = String(values.title ?? '').trim()
  if (!title) throw new Error('A job title is required.')
  const changes = { title }
  const description = String(values.description ?? '').trim()
  if (description) changes.description = description
  const { data, error } = await supabase.from('jobs')
    .update(changes)
    .eq('id', jobId)
    .eq('company_id', companyId)
    .eq('status', 'draft')
    .select('id')
    .maybeSingle()
  if (error) throw new Error('Could not update this draft. Please check your access and try again.')
  if (!data) throw new Error('Draft not found or you do not have permission to edit it.')
}

export async function listPublicJobs() {
  requireSupabase()

  const { data, error } = await applyPublicVisibility(
    supabase.from('jobs').select(PUBLIC_JOB_SELECT),
  ).order('published_at', { ascending: false, nullsFirst: false })

  if (error) throw new Error('Could not load job listings. Please try again.')
  return data ?? []
}

export async function getPublicJob(id) {
  requireSupabase()
  if (!id) return null

  const { data, error } = await applyPublicVisibility(
    supabase.from('jobs').select(PUBLIC_JOB_SELECT).eq('id', id),
  ).maybeSingle()

  if (error) throw new Error('Could not load this job. Please try again.')
  return data
}
