import { supabase } from './supabase'

const PUBLIC_COURSE_FIELDS = 'id,title,description,language,level,status,created_at,updated_at'
const PUBLIC_LESSON_FIELDS = 'id,course_id,title,content,resource_url,position,created_at'

function requireClient() {
  if (!supabase) throw new Error('Course listings are not configured.')
}

export async function listPublicCourses() {
  requireClient()
  const { data, error } = await supabase
    .from('courses')
    .select(PUBLIC_COURSE_FIELDS)
    .eq('status', 'published')
    .order('created_at', { ascending: false })
  if (error) throw new Error('Could not load courses. Please try again.')
  return data ?? []
}

export async function getPublicCourse(id) {
  requireClient()
  if (!id) return null
  const { data, error } = await supabase
    .from('courses')
    .select(`${PUBLIC_COURSE_FIELDS},lessons(${PUBLIC_LESSON_FIELDS})`)
    .eq('status', 'published')
    .eq('id', id)
    .maybeSingle()
  if (error) throw new Error('Could not load this course. Please try again.')
  return data ? { ...data, lessons: [...(data.lessons ?? [])].sort((a, b) => Number(a.position) - Number(b.position)) } : null
}

function authRequiredError() {
  const error = new Error('Sign in to manage your learning.')
  error.code = 'AUTH_REQUIRED'
  return error
}

export function isLearningAuthRequiredError(error) {
  return error?.code === 'AUTH_REQUIRED'
}

async function currentUserId() {
  requireClient()
  const { data, error } = await supabase.auth.getUser()
  if (error) {
    const expiredSessionCodes = new Set(['session_not_found', 'refresh_token_not_found', 'invalid_refresh_token', 'invalid_jwt', 'jwt_expired'])
    if (error.status === 401 || expiredSessionCodes.has(error.code)) throw authRequiredError()
    throw new Error('Could not verify your current session.')
  }
  if (!data.user) throw authRequiredError()
  return data.user.id
}

export async function getMyEnrollments() {
  const userId = await currentUserId()
  const { data, error } = await supabase
    .from('course_enrollments')
    .select('course_id,user_id,enrolled_at,completed_at')
    .eq('user_id', userId)
    .order('enrolled_at', { ascending: false })
  if (error) throw new Error('Could not load your enrolled courses.')
  return data ?? []
}

export async function getMyEnrollment(courseId) {
  const userId = await currentUserId()
  const { data, error } = await supabase
    .from('course_enrollments')
    .select('course_id,user_id,enrolled_at,completed_at')
    .eq('course_id', courseId)
    .eq('user_id', userId)
    .maybeSingle()
  if (error) throw new Error('Could not check your enrollment.')
  return data
}

export async function enrollInCourse(courseId) {
  const userId = await currentUserId()
  const publishedCourse = await getPublicCourse(courseId)
  if (!publishedCourse) throw new Error('This course is not currently published.')

  const { error } = await supabase
    .from('course_enrollments')
    .insert({ course_id: courseId, user_id: userId })
  if (error?.code === '23505') return { alreadyEnrolled: true }
  if (error) throw new Error('Could not enroll in this course.')
  return { alreadyEnrolled: false }
}

export async function getMyLessonProgress(lessonIds) {
  const uniqueLessonIds = [...new Set(lessonIds ?? [])]
  if (uniqueLessonIds.length === 0) return []

  const userId = await currentUserId()
  const { data, error } = await supabase
    .from('lesson_progress')
    .select('lesson_id,user_id,completed_at')
    .eq('user_id', userId)
    .in('lesson_id', uniqueLessonIds)

  if (error) throw new Error('Could not load lesson progress under the current permissions.')
  return data ?? []
}

export async function completeLesson({ courseId, lessonId }) {
  const userId = await currentUserId()
  const course = await getPublicCourse(courseId)
  if (!course || !course.lessons.some((lesson) => String(lesson.id) === String(lessonId))) {
    throw new Error('This lesson is not part of a currently published course.')
  }

  const { data: enrollment, error: enrollmentError } = await supabase
    .from('course_enrollments')
    .select('course_id')
    .eq('course_id', courseId)
    .eq('user_id', userId)
    .maybeSingle()
  if (enrollmentError) throw new Error('Could not verify your course enrollment.')
  if (!enrollment) throw new Error('Enroll in this course before recording lesson progress.')

  const completedAt = new Date().toISOString()
  const { error } = await supabase.from('lesson_progress').insert({
    lesson_id: lessonId,
    user_id: userId,
    completed_at: completedAt,
  })

  if (error?.code === '23505') {
    const existingProgress = await getMyLessonProgress([lessonId])
    const existing = existingProgress.find((progress) => String(progress.lesson_id) === String(lessonId))
    if (existing?.completed_at) return { progress: existing, alreadyCompleted: true }
    throw new Error('A progress record already exists but is not marked complete; the current operation cannot update it.')
  }
  if (error) throw new Error('Could not save lesson completion. Check the current lesson progress permissions.')

  return {
    progress: { lesson_id: lessonId, user_id: userId, completed_at: completedAt },
    alreadyCompleted: false,
  }
}
