import { supabase } from './supabase'

const PROFICIENCY_LEVELS = ['beginner', 'intermediate', 'advanced', 'expert']

function requireClient() {
  if (!supabase) throw new Error('Skills are not configured.')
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

function throwQueryError(error, message) {
  if (error) throw new Error(message)
}

export async function getSkillOptions() {
  await currentUserId()
  const { data, error } = await supabase.from('skills').select('id,name,category').order('name')
  throwQueryError(error, 'Could not load the available skills.')
  return data ?? []
}

export async function getOwnSkills(skillOptions) {
  const userId = await currentUserId()
  const { data: links, error: linksError } = await supabase.from('user_skills').select('user_id,skill_id,proficiency').eq('user_id', userId)
  throwQueryError(linksError, 'Could not load your skills. Check your existing skill permissions.')
  let skills = skillOptions
  if (!skills) {
    const result = await supabase.from('skills').select('id,name,category').order('name')
    throwQueryError(result.error, 'Could not load the skill catalog.')
    skills = result.data ?? []
  }
  const skillsById = new Map((skills ?? []).map((skill) => [String(skill.id), skill]))
  return (links ?? []).map((link) => ({ ...link, skill: skillsById.get(String(link.skill_id)) ?? null }))
}

export async function addOwnSkill(skillId, proficiency) {
  const userId = await currentUserId()
  if (!PROFICIENCY_LEVELS.includes(proficiency)) throw new Error('Choose a supported proficiency level.')
  const { error } = await supabase.from('user_skills').insert({ user_id: userId, skill_id: skillId, proficiency })
  throwQueryError(error, 'Could not add this skill. It may already be on your profile or restricted by permissions.')
}

export async function updateOwnSkill(skillId, proficiency) {
  const userId = await currentUserId()
  if (!PROFICIENCY_LEVELS.includes(proficiency)) throw new Error('Choose a supported proficiency level.')
  const { data, error } = await supabase.from('user_skills').update({ proficiency }).eq('user_id', userId).eq('skill_id', skillId).select('user_id,skill_id').maybeSingle()
  throwQueryError(error, 'Could not update this skill. Check your existing skill permissions.')
  if (!data) throw new Error('This skill could not be updated. It may be unavailable or restricted by permissions.')
}

export async function removeOwnSkill(skillId) {
  const userId = await currentUserId()
  const { data, error } = await supabase.from('user_skills').delete().eq('user_id', userId).eq('skill_id', skillId).select('user_id,skill_id').maybeSingle()
  throwQueryError(error, 'Could not remove this skill. Check your existing skill permissions.')
  if (!data) throw new Error('This skill could not be removed. It may be unavailable or restricted by permissions.')
}
