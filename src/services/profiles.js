import { supabase } from './supabase.js'
import { readOwnProfile } from './profileData.js'

const PROFILE_FIELDS = 'id,display_name,avatar_url,bio,country,city,preferred_language,created_at,updated_at'

function requireClient() {
  if (!supabase) throw new Error('Profile storage is not configured.')
}

async function currentUserId(client = supabase) {
  if (!client) throw new Error('Profile storage is not configured.')
  const { data, error } = await client.auth.getUser()
  if (error || !data?.user) {
    const authError = new Error('Your session has expired. Please sign in again.')
    authError.code = 'AUTH_REQUIRED'
    throw authError
  }
  return data.user.id
}

export async function getOwnProfile() {
  requireClient()
  return readOwnProfile(supabase)
}

export async function saveOwnProfile(profile) {
  const userId = await currentUserId()
  const values = {
    id: userId,
    display_name: profile.display_name.trim(),
    avatar_url: profile.avatar_url.trim() || null,
    bio: profile.bio.trim() || null,
    country: profile.country.trim() || null,
    city: profile.city.trim() || null,
    preferred_language: profile.preferred_language,
  }
  const { data, error } = await supabase
    .from('profiles')
    .upsert(values, { onConflict: 'id' })
    .select(PROFILE_FIELDS)
    .single()

  if (error) throw new Error('Could not save your profile. Check the existing profile permissions and schema.')
  return data
}
