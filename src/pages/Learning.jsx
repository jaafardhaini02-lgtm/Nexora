import { useEffect, useMemo, useState } from 'react'
import Navbar from '../components/Navbar'
import EditorialImage from '../components/EditorialImage'
import { useLanguage } from '../context/language-context'
import { listPublicCourses } from '../services/courses'

const copy = {
  en: { title: 'Explore learning', intro: 'Browse courses currently published on Nexora.', search: 'Search course titles and descriptions', loading: 'Loading courses…', empty: 'No published courses are available yet.', error: 'Courses could not be loaded.', retry: 'Try again', view: 'View course', imageAlt: 'An open book and study materials beside a laptop' },
  ar: { title: 'استكشف التعلّم', intro: 'تصفّح الدورات المنشورة حاليًا على Nexora.', search: 'ابحث في عناوين الدورات ووصفها', loading: 'جارٍ تحميل الدورات…', empty: 'لا توجد دورات منشورة متاحة حاليًا.', error: 'تعذر تحميل الدورات.', retry: 'أعد المحاولة', view: 'عرض الدورة', imageAlt: 'كتاب مفتوح ومواد دراسية بجوار حاسوب محمول' },
}

function Learning() {
  const { language, isArabic } = useLanguage()
  const t = copy[language]
  const [courses, setCourses] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function retry() {
    setLoading(true); setError('')
    try { setCourses(await listPublicCourses()) } catch (err) { setError(err.message || t.error) } finally { setLoading(false) }
  }

  useEffect(() => {
    let active = true
    listPublicCourses().then((data) => { if (active) setCourses(data) })
      .catch((err) => { if (active) setError(err.message || 'Could not load courses.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const visibleCourses = useMemo(() => {
    const query = search.trim().toLocaleLowerCase()
    return courses.filter((course) => !query || [course.title, course.description]
      .some((value) => String(value ?? '').toLocaleLowerCase().includes(query)))
  }, [courses, search])

  return (
    <div className="site-shell" dir={isArabic ? 'rtl' : 'ltr'}><Navbar />
      <main className="listing-page">
        <header className="listing-heading listing-heading-media"><div><span className="section-kicker">NEXORA / LEARNING</span><h1>{t.title}</h1><p>{t.intro}</p></div><EditorialImage className="listing-heading-image" src="https://images.unsplash.com/photo-1769794371055-54436b54577e?auto=format&fit=crop&fm=jpg&ixlib=rb-4.1.0&q=78&w=1200" alt={t.imageAlt} /></header>
        <div className="course-search"><label><span>{t.search}</span><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} /></label></div>
        {loading ? <p className="listing-empty" role="status">{t.loading}</p> : error ? <div className="listing-error" role="alert"><p>{error}</p><button className="secondary-button" onClick={retry}>{t.retry}</button></div> : visibleCourses.length === 0 ? <p className="listing-empty" role="status">{t.empty}</p> : (
          <div className="job-grid course-grid">{visibleCourses.map((course) => <article className="job-card course-card" key={course.id}>
            <div className="job-card-meta"><span className="course-language">{course.language?.toUpperCase()}</span><span className="job-badge">{course.level}</span></div>
            <h2>{course.title}</h2>
            {course.description && <p className="job-summary">{course.description}</p>}
            <a className="primary-button" href={`/learning/${encodeURIComponent(course.id)}`}>{t.view}</a>
          </article>)}</div>
        )}
      </main>
    </div>
  )
}

export default Learning
