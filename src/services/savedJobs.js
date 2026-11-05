import { getPublicJob } from './jobs'
import { supabase } from './supabase'

function authRequiredError() {
  const error = new Error('Sign in to manage saved jobs.')
  error.code = 'AUTH_REQUIRED'
  return error
}

function isInvalidAuthSession(error) {
  return error?.name === 'AuthSessionMissingError'
    || (error?.name === 'AuthApiError' && (error.status === 401 || error.code === 'invalid_jwt'))
}

async function currentUserId() {
  if (!supabase) throw new Error('Saved jobs are not configured yet.')
  const { data, error } = await supabase.auth.getUser()
  if (error) {
    if (isInvalidAuthSession(error)) throw authRequiredError()
    throw new Error('Could not verify your session. Please try again.')
  }
  if (!data?.user) throw authRequiredError()
  return data.user.id
}

export function isAuthRequiredError(error) {
  return error?.code === 'AUTH_REQUIRED'
}

export async function listMySavedJobIds() {
  const userId = await currentUserId()
  const { data, error } = await supabase
    .from('saved_jobs')
    .select('job_id')
    .eq('user_id', userId)

  if (error) throw new Error('Could not load saved jobs.')
  return (data ?? []).map(({ job_id: jobId }) => jobId)
}

export async function isMyJobSaved(jobId) {
  const userId = await currentUserId()
  const { data, error } = await supabase
    .from('saved_jobs')
    .select('job_id')
    .eq('user_id', userId)
    .eq('job_id', jobId)
    .maybeSingle()

  if (error) throw new Error('Could not check saved job status.')
  return Boolean(data)
}

export async function saveJob(jobId) {
  const userId = await currentUserId()
  const { error } = await supabase
    .from('saved_jobs')
    .insert({ user_id: userId, job_id: jobId })

  if (error && error.code !== '23505') throw new Error('Could not save this job.')
}

export async function unsaveJob(jobId) {
  const userId = await currentUserId()
  const { error } = await supabase
    .from('saved_jobs')
    .delete()
    .eq('user_id', userId)
    .eq('job_id', jobId)

  if (error) throw new Error('Could not remove this saved job.')
}

export async function listMySavedJobs() {
  const jobIds = await listMySavedJobIds()
  return Promise.all(jobIds.map(async (jobId) => ({
    jobId,
    job: await getPublicJob(jobId),
  })))
}
