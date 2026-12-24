import { useEffect, useState } from 'react'
import UserWorkspace from '../components/UserWorkspace'
import { useAuth } from '../context/auth-context'
import { useLanguage } from '../context/language-context'
import { getMyEnrollments, getMyLessonProgress, getPublicCourse, isLearningAuthRequiredError } from '../services/courses'
import { calculateCourseProgress } from '../utils/courseProgress'

const copy = {
  en: {
    title: 'My learning', intro: 'Courses you have enrolled in.', loading: 'Loading your courses…', empty: 'You are not enrolled in any courses yet.',
    retry: 'Try again', open: 'Open course', unavailable: 'This course is no longer published.', enrolled: 'Enrolled', completed: 'Completed',
    progress: 'Lesson progress', loadError: 'Could not load your courses or lesson progress.',
  },
  ar: {
    title: 'دوراتي', intro: 'الدورات التي سجّلت فيها.', loading: 'جارٍ تحميل دوراتك…', empty: 'لم تسجّل في أي دورة بعد.',
    retry: 'أعد المحاولة', open: 'فتح الدورة', unavailable: 'لم تعد هذه الدورة منشورة.', enrolled: 'مسجّل فيها', completed: 'مكتملة',
    progress: 'تقدّم الدروس', loadError: 'تعذر تحميل دوراتك أو تقدّم الدروس.',
  },
}

function MyLearning() {
  const { language } = useLanguage()
  const { user } = useAuth()
  const t = copy[language]
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function load() {
    setLoading(true)
    setError('')
    try {
      const enrollments = await getMyEnrollments()
      const loaded = await Promise.all(enrollments.map(async (enrollment) => {
        const course = await getPublicCourse(enrollment.course_id)
        const progress = course ? await getMyLessonProgress(course.lessons.map((lesson) => lesson.id)) : []
        return { enrollment, course, progress }
      }))
      setItems(loaded)
    } catch (err) {
      if (isLearningAuthRequiredError(err)) {
        const returnTo = `${window.location.pathname}${window.location.search}`
        window.location.assign(`/login?authRequired=1&returnTo=${encodeURIComponent(returnTo)}`)
      } else setError(t.loadError)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    getMyEnrollments().then((enrollments) => Promise.all(enrollments.map(async (enrollment) => {
      const course = await getPublicCourse(enrollment.course_id)
      const progress = course ? await getMyLessonProgress(course.lessons.map((lesson) => lesson.id)) : []
      return { enrollment, course, progress }
    }))).then((loaded) => {
      if (active) setItems(loaded)
    }).catch((err) => {
      if (!active) return
      if (isLearningAuthRequiredError(err)) {
        const returnTo = `${window.location.pathname}${window.location.search}`
        window.location.assign(`/login?authRequired=1&returnTo=${encodeURIComponent(returnTo)}`)
      } else setError(t.loadError)
    }).finally(() => {
      if (active) setLoading(false)
    })
    return () => { active = false }
  }, [t.loadError, user?.id])

  return (
    <UserWorkspace>
      <main className="listing-page my-learning-page">
        <header className="listing-heading">
          <span className="section-kicker">NEXORA / LEARNING</span>
          <h1>{t.title}</h1>
          <p>{t.intro}</p>
        </header>
        {loading && <p className="listing-empty" role="status">{t.loading}</p>}
        {!loading && error && <div className="listing-error" role="alert"><p>{error}</p><button className="secondary-button" type="button" onClick={load}>{t.retry}</button></div>}
        {!loading && !error && items.length === 0 && <p className="listing-empty">{t.empty}</p>}
        {!loading && !error && items.length > 0 && (
          <div className="job-grid course-grid">
            {items.map(({ enrollment, course, progress }) => {
              const progressSummary = calculateCourseProgress(course?.lessons ?? [], progress)
              const { totalLessons, completedLessons, percent: progressPercent, complete: lessonsComplete } = progressSummary
              return (
              <article className="job-card course-card my-course-card" key={`${enrollment.course_id}:${enrollment.user_id}`}>
                {course && <div className="my-course-art" aria-hidden="true"><span>{course.title?.trim()?.slice(0, 1) || ''}</span><i /><b /></div>}
                <span className={`course-completion-badge${lessonsComplete ? ' is-complete' : ''}`}>{lessonsComplete ? t.completed : t.enrolled}</span>
                <h2>{course?.title || t.unavailable}</h2>
                {course?.description && <p className="job-summary">{course.description}</p>}
                {course && <div className="my-course-progress">
                  <div className="my-course-progress-label"><span>{t.progress}</span><strong>{progressPercent}%</strong></div>
                  <div className="my-course-progress-track" role="progressbar" aria-label={t.progress} aria-valuemin="0" aria-valuemax="100" aria-valuenow={progressPercent}>
                    <span style={{ inlineSize: `${progressPercent}%` }} />
                  </div>
                  <span className="my-course-progress-count">{completedLessons}/{totalLessons}</span>
                </div>}
                {course && <a className="primary-button" href={`/learning/${encodeURIComponent(enrollment.course_id)}`}>{t.open}</a>}
              </article>
            )})}
          </div>
        )}
      </main>
    </UserWorkspace>
  )
}

export default MyLearning
