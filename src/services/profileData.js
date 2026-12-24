const PROFILE_FIELDS = 'id,display_name,avatar_url,bio,country,city,preferred_language,created_at,updated_at'

export async function readOwnProfile(client) {
  if (!client) throw new Error('Profile storage is not configured.')
  const { data: authData, error: authError } = await client.auth.getUser()
  if (authError || !authData?.user) {
    const authRequired = new Error('Your session has expired. Please sign in again.')
    authRequired.code = 'AUTH_REQUIRED'
    throw authRequired
  }

  const { data, error } = await client.from('profiles')
    .select(PROFILE_FIELDS)
    .eq('id', authData.user.id)
    .maybeSingle()
  if (error) throw new Error('Could not load your profile. Check the existing profile permissions and schema.')
  return data
}
