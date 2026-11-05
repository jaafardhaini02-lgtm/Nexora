import { supabase } from './supabase'

const VERIFIED_STATUSES = ['approved', 'verified']
const PUBLIC_COMPANY_FIELDS = 'id,name,slug,description,website,logo_url,country,city,verification_status,created_at,updated_at'
const OWNED_COMPANY_FIELDS = `owner_id,${PUBLIC_COMPANY_FIELDS}`
const COMPANY_EDITABLE_FIELDS = ['name', 'slug', 'description', 'website', 'logo_url', 'country', 'city']

function requireClient() {
  if (!supabase) throw new Error('Company listings are not configured.')
}

async function currentUserId() {
  requireClient()
  const { data, error } = await supabase.auth.getUser()
  if (error || !data?.user) {
    const authError = new Error('Your session has expired. Please sign in again.')
    authError.code = 'AUTH_REQUIRED'
    throw authError
  }
  return data.user.id
}

function editableCompanyValues(values) {
  const company = {
    name: String(values.name ?? '').trim(),
    slug: String(values.slug ?? '').trim(),
  }
  for (const field of COMPANY_EDITABLE_FIELDS) {
    if (field === 'name' || field === 'slug') continue
    const value = String(values[field] ?? '').trim()
    if (value) company[field] = value
  }
  return company
}

export async function listMyCompanies() {
  const userId = await currentUserId()
  const { data, error } = await supabase.from('companies')
    .select(OWNED_COMPANY_FIELDS)
    .eq('owner_id', userId)
    .order('name')
  if (error) throw new Error('Could not load your companies. Please try again.')
  return data ?? []
}

export async function createCompanyRequest(values) {
  const ownerId = await currentUserId()
  const company = editableCompanyValues(values)
  if (!company.name || !company.slug) throw new Error('Company name and slug are required.')

  const { error } = await supabase.from('companies').insert({
    ...company,
    owner_id: ownerId,
    verification_status: 'pending',
  })
  if (error) throw new Error('Could not submit the company request. Check the required fields or whether this slug is already used.')
}

export async function updateMyCompany(companyId, values) {
  const ownerId = await currentUserId()
  const company = editableCompanyValues(values)
  if (!company.name || !company.slug) throw new Error('Company name and slug are required.')

  const { data, error } = await supabase.from('companies')
    .update(company)
    .eq('id', companyId)
    .eq('owner_id', ownerId)
    .select('id')
    .maybeSingle()
  if (error) throw new Error('Could not update this company. Please check your access and try again.')
  if (!data) throw new Error('Company not found or you do not have permission to edit it.')
}

function verifiedCompanies(query) {
  return query.in('verification_status', VERIFIED_STATUSES)
}

export async function listPublicCompanies() {
  requireClient()
  const { data, error } = await verifiedCompanies(
    supabase.from('companies').select(PUBLIC_COMPANY_FIELDS),
  ).order('name')
  if (error) throw new Error('Could not load companies. Please try again.')
  return data ?? []
}

export async function getPublicCompany(id) {
  requireClient()
  if (!id) return null
  const { data, error } = await verifiedCompanies(
    supabase.from('companies').select(PUBLIC_COMPANY_FIELDS).eq('id', id),
  ).maybeSingle()
  if (error) throw new Error('Could not load this company. Please try again.')
  return data
}
