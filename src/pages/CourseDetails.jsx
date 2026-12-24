import { useEffect, useState } from 'react'
import Navbar from '../components/Navbar'
import { useAuth } from '../context/auth-context'
import { useLanguage } from '../context/language-context'
import { completeLesson, enrollInCourse, getMyEnrollment, getMyLessonProgress, getPublicCourse, isLearningAuthRequiredError } from '../services/courses'
import { calculateCourseProgress } from '../utils/courseProgress'

const copy = {
  en: {
    loading: 'Loading course…', unavailable: 'This course is unavailable.', error: 'Could not load this course.', back: 'All courses', lessons: 'Course lessons', resource: 'Open learning resource', noLessons: 'No lessons are available for this course yet.',
    enroll: 'Enroll in course', enrolled: 'You are enrolled in this course.', already: 'You were already enrolled in this course.', signIn: 'Sign in to enroll', enrolling: 'Enrolling…', checkEnrollment: 'Checking enrollment…',
    enrollmentError: 'Could not check or update your enrollment.', progressLoading: 'Loading lesson progress…', progressError: 'Could not load or save lesson progress.', progressRetry: 'Retry progress loading', progress: 'Course progress', completed: 'Completed', notCompleted: 'Not completed', markComplete: 'Mark complete', markingComplete: 'Saving…', myLearning: 'My learning',
  },
  ar: {
    loading: 'جارٍ تحميل الدورة…', unavailable: 'هذه الدورة غير متاحة.', error: 'تعذر تحميل هذه الدورة.', back: 'كل الدورات', lessons: 'دروس الدورة', resource: 'فتح مورد التعلّم', noLessons: 'لا توجد دروس متاحة لهذه الدورة حتى الآن.',
    enroll: 'التسجيل في الدورة', enrolled: 'أنت مسجّل في هذه الدورة.', already: 'أنت مسجّل في هذه الدورة مسبقًا.', signIn: 'سجّل الدخول للتسجيل', enrolling: 'جارٍ التسجيل…', checkEnrollment: 'جارٍ التحقق من التسجيل…',
    enrollmentError: 'تعذر التحقق من التسجيل أو إتمامه.', progressLoading: 'جارٍ تحميل تقدّم الدروس…', progressError: 'تعذر تحميل أو حفظ تقدّم الدرس.', progressRetry: 'إعادة تحميل التقدّم', progress: 'التقدّم في الدورة', completed: 'مكتمل', notCompleted: 'غير مكتمل', markComplete: 'تعليم كمكتمل', markingComplete: 'جارٍ الحفظ…', myLearning: 'دوراتي',
  },
}

function safeResource(value) {
  try { const url = new URL(value); return ['https:', 'http:'].includes(url.protocol) ? url.href : '' } catch { return '' }
}

function courseLevelLabel(level, language) {
  const value = String(level ?? '').trim()
  const labels = language === 'ar'
    ? { beginner: 'مبتدئ', intermediate: 'متوسط', advanced: 'متقدم', expert: 'خبير' }
    : { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced', expert: 'Expert' }
  return labels[value.toLowerCase()] || value
}

function courseLanguageLabel(value, language) {
  const normalized = String(value ?? '').trim().toLowerCase()
  const labels = language === 'ar'
    ? { en: 'الإنجليزية', english: 'الإنجليزية', ar: 'العربية', arabic: 'العربية' }
    : { en: 'English', english: 'English', ar: 'Arabic', arabic: 'Arabic' }
  return labels[normalized] || String(value ?? '').toUpperCase()
}

function goToLogin() {
  const returnTo = `${window.location.pathname}${window.location.search}`
  window.location.assign(`/login?authRequired=1&returnTo=${encodeURIComponent(returnTo)}`)
}

function CourseDetails({ id }) {
  const { language, isArabic } = useLanguage()
  const { user, loading: authLoading } = useAuth()
  const t = copy[language]
  const [course, setCourse] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [enrollment, setEnrollment] = useState(null)
  const [enrollmentOwnerKey, setEnrollmentOwnerKey] = useState('')
  const [enrollmentError, setEnrollmentError] = useState('')
  const [enrolling, setEnrolling] = useState(false)
  const [notice, setNotice] = useState('')
  const [lessonProgress, setLessonProgress] = useState({})
  const [progressLoadedKey, setProgressLoadedKey] = useState('')
  const [progressFailureKey, setProgressFailureKey] = useState('')
  const [progressBusyId, setProgressBusyId] = useState('')

  async function retry() {
    setLoading(true)
    setError('')
    try { setCourse(await getPublicCourse(id)) } catch { setError(t.error) } finally { setLoading(false) }
  }

  useEffect(() => {
    let active = true
    getPublicCourse(id).then((data) => { if (active) setCourse(data) })
      .catch(() => { if (active) setError(t.error) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [id, t.error])

  useEffect(() => {
    if (authLoading || !user || !course) return undefined
    let active = true
    const ownerKey = `${user.id}:${course.id}`
    getMyEnrollment(course.id).then((record) => {
      if (active) {
        setEnrollment(record)
        setEnrollmentOwnerKey(ownerKey)
        setEnrollmentError('')
      }
    }).catch((err) => {
      if (!active) return
      if (isLearningAuthRequiredError(err)) goToLogin()
      else setEnrollmentError(t.enrollmentError)
      setEnrollmentOwnerKey(ownerKey)
    })
    return () => { active = false }
  }, [authLoading, user, course, t.enrollmentError])

  async function handleEnroll() {
    if (!user || !course) return
    setEnrolling(true)
    setEnrollmentError('')
    setNotice('')
    try {
      const result = await enrollInCourse(course.id)
      const record = await getMyEnrollment(course.id)
      setEnrollment(record)
      setEnrollmentOwnerKey(`${user.id}:${course.id}`)
      setNotice(result.alreadyEnrolled ? t.already : t.enrolled)
    } catch (err) {
      if (isLearningAuthRequiredError(err)) goToLogin()
      else setEnrollmentError(t.enrollmentError)
    } finally {
      setEnrolling(false)
    }
  }

  const enrollmentKey = user && course ? `${user.id}:${course.id}` : ''
  const enrollmentChecked = enrollmentKey && enrollmentOwnerKey === enrollmentKey
  const isEnrolled = Boolean(enrollmentChecked && enrollment?.user_id === user?.id && String(enrollment.course_id) === String(course?.id))
  const progressOwnerKey = `${user?.id}:${course?.id}`
  const progressError = isEnrolled && progressFailureKey === progressOwnerKey
  const progressLoading = isEnrolled && progressLoadedKey !== progressOwnerKey && !progressError
  const visibleProgress = progressLoadedKey === progressOwnerKey ? lessonProgress : {}
  const progressPercent = calculateCourseProgress(course?.lessons ?? [], Object.values(visibleProgress)).percent

  async function loadProgress() {
    if (!course || !isEnrolled) return
    setProgressLoadedKey('')
    setProgressFailureKey('')
    try {
      const records = await getMyLessonProgress(course.lessons.map((lesson) => lesson.id))
      setLessonProgress(Object.fromEntries(records.map((record) => [String(record.lesson_id), record])))
      setProgressLoadedKey(`${user.id}:${course.id}`)
    } catch (err) {
      if (isLearningAuthRequiredError(err)) goToLogin()
      else setProgressFailureKey(`${user.id}:${course.id}`)
    }
  }

  useEffect(() => {
    if (authLoading || !user?.id || !course || !isEnrolled) return undefined
    let active = true
    const ownerKey = `${user.id}:${course.id}`
    getMyLessonProgress(course.lessons.map((lesson) => lesson.id)).then((records) => {
      if (active) {
        setLessonProgress(Object.fromEntries(records.map((record) => [String(record.lesson_id), record])))
        setProgressLoadedKey(ownerKey)
        setProgressFailureKey('')
      }
    }).catch((err) => {
      if (!active) return
      if (isLearningAuthRequiredError(err)) goToLogin()
      else setProgressFailureKey(ownerKey)
    })
    return () => { active = false }
  }, [authLoading, user?.id, course, isEnrolled])

  async function handleCompleteLesson(lessonId) {
    setProgressBusyId(String(lessonId))
    setProgressFailureKey('')
    try {
      const result = await completeLesson({ courseId: course.id, lessonId })
      setLessonProgress((current) => ({ ...current, [String(lessonId)]: result.progress }))
      setProgressLoadedKey(`${user.id}:${course.id}`)
    } catch (err) {
      if (isLearningAuthRequiredError(err)) goToLogin()
      else setProgressFailureKey(`${user.id}:${course.id}`)
    } finally {
      setProgressBusyId('')
    }
  }

  return (
    <div className="site-shell" dir={isArabic ? 'rtl' : 'ltr'}><Navbar />
      <main className="listing-page">
        <a className="text-link" href="/learning">← {t.back}</a>
        {loading ? <p className="listing-empty" role="status">{t.loading}</p> : error ? <div className="listing-error" role="alert"><p>{error}</p><button className="secondary-button" onClick={retry}>{isArabic ? 'أعد المحاولة' : 'Try again'}</button></div> : !course ? <p className="listing-empty">{t.unavailable}</p> : <>
          <article className="job-detail-card">
            <div className="course-detail-art" aria-hidden="true"><span>{course.title?.trim()?.slice(0, 1) || ''}</span><i /><b /></div>
            <span className="section-kicker">{courseLanguageLabel(course.language, language)}{course.language && course.level ? ' · ' : ''}{courseLevelLabel(course.level, language)}</span>
            <h1>{course.title}</h1>
            {course.description && <div className="job-description">{course.description}</div>}
            <div className="enrollment-panel">
              {!user && !authLoading && <a className="primary-button" href={`/login?authRequired=1&returnTo=${encodeURIComponent(window.location.pathname)}`}>{t.signIn}</a>}
              {authLoading && <p role="status">{t.checkEnrollment}</p>}
              {user && !enrollmentChecked && <p role="status">{t.checkEnrollment}</p>}
              {user && enrollmentChecked && isEnrolled && <p className="form-success" role="status">{notice || t.enrolled}</p>}
              {user && enrollmentChecked && !isEnrolled && !enrollmentError && <button className="primary-button" type="button" disabled={enrolling} onClick={handleEnroll}>{enrolling ? t.enrolling : t.enroll}</button>}
              {enrollmentError && <p className="form-error" role="alert">{enrollmentError}</p>}
              {notice && isEnrolled && <a className="text-link" href="/my-learning">{t.myLearning}</a>}
            </div>
          </article>
          <section className="lesson-section"><h2>{t.lessons}</h2>
            {isEnrolled && <p className="listing-empty" role="status">{t.progress}: {progressLoading ? t.progressLoading : progressError ? '—' : `${progressPercent}%`}</p>}
            {isEnrolled && progressError && <div className="listing-error" role="alert"><p>{progressError}</p><button className="secondary-button" type="button" onClick={loadProgress} disabled={progressLoading}>{t.progressRetry}</button></div>}
            {course.lessons.length === 0 ? <p className="listing-empty">{t.noLessons}</p> : <div className="lesson-list">{course.lessons.map((lesson, index) => {
              const resource = safeResource(lesson.resource_url)
              const completed = Boolean(visibleProgress[String(lesson.id)]?.completed_at)
              return <article className="lesson-card" key={lesson.id}>
                <span className="section-kicker">{index + 1}</span><h3>{lesson.title}</h3>
                {lesson.content && <div className="lesson-content">{lesson.content}</div>}
                {resource && <a className="text-link" href={resource} target="_blank" rel="noreferrer">{t.resource}</a>}
                {isEnrolled && <div className="lesson-progress">
                  {progressLoading ? <p role="status">{t.progressLoading}</p> : !progressError && <>
                    <p>{completed ? t.completed : t.notCompleted}</p>
                    {!completed && <button className="secondary-button" type="button" disabled={Boolean(progressBusyId)} onClick={() => handleCompleteLesson(lesson.id)}>{progressBusyId === String(lesson.id) ? t.markingComplete : t.markComplete}</button>}
                  </>}
                </div>}
              </article>
            })}</div>}
          </section>
        </>}
      </main>
    </div>
  )
}

export default CourseDetails
