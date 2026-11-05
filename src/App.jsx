


import { lazy, useEffect, useState } from 'react'
import './App.css'
import './design-system.css'
import Navbar from './components/Navbar'
const Login = lazy(() => import('./pages/Login'))
const Register = lazy(() => import('./pages/Register'))
const PasswordReset = lazy(() => import('./pages/PasswordReset'))
const Jobs = lazy(() => import('./pages/Jobs'))
const JobDetails = lazy(() => import('./pages/JobDetails'))
const Applications = lazy(() => import('./pages/Applications'))
const SavedJobs = lazy(() => import('./pages/SavedJobs'))
const Profile = lazy(() => import('./pages/Profile'))
const Skills = lazy(() => import('./pages/Skills'))
const Companies = lazy(() => import('./pages/Companies'))
const CompanyDetails = lazy(() => import('./pages/CompanyDetails'))
const Learning = lazy(() => import('./pages/Learning'))
const CourseDetails = lazy(() => import('./pages/CourseDetails'))
const MyLearning = lazy(() => import('./pages/MyLearning'))
const CompanyDashboard = lazy(() => import('./pages/CompanyDashboard'))
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'))
const CareerAssistant = lazy(() => import('./pages/CareerAssistant'))
const Projects = lazy(() => import('./pages/Projects'))
const Notifications = lazy(() => import('./pages/Notifications'))
import ProtectedRoute from './components/ProtectedRoute'
import { useLanguage } from './context/language-context'
import { apiRequest } from './services/api'
import CompanyLogo from './components/CompanyLogo'
import { listPublicJobs } from './services/jobs'
import { jobLocationOf } from './utils/jobFilters'

const translations = {
  en: {
    eyebrow: 'YOUR NEXT CHAPTER STARTS HERE',
    title: 'Your talent deserves',
    accent: 'a bigger future.',
    description:
      'Discover meaningful careers, develop valuable skills, and connect with opportunities that move you forward.',
    searchPlaceholder: 'Job title, company, or keyword',
    locationPlaceholder: 'City or country',
    search: 'Explore jobs',
    opportunities: 'Explore opportunities',
    opportunitiesText: 'Find a role that matches your ambitions.',
    learning: 'Build your skills',
    learningText: 'Learn practical skills for the world of work.',
    growth: 'Grow your career',
    growthText: 'Showcase your projects and experience.',
    footer: 'Connecting talent with opportunity.',
    test: 'Test Backend Connection',
    connected: 'Connected',
    notConnected: 'Not connected',
    connecting: 'Connecting...',
    initial: 'Not connected yet',
    searchHint: 'Search current published roles from approved companies.',
    experience: 'THE NEXORA EXPERIENCE',
    careers: '01 / CAREERS',
    learningCategory: '02 / LEARNING',
    future: '03 / YOUR FUTURE',
    development: 'DEVELOPMENT STATUS',
    connectionStatus: 'Nexora connection status',
    unavailable: 'This section is not available yet.',
    returnHome: 'Return to home',
    browseJobs: 'Browse jobs',
    browseLearning: 'Browse learning',
    visualLabel: 'CAREER POSSIBILITIES, IN FOCUS',
    visualTitle: 'Make room for what comes next.',
    latestJobs: 'Latest jobs', viewAllJobs: 'View all jobs', latestJobsLoading: 'Loading current openings…',
    latestJobsEmpty: 'No published jobs are available right now.', latestJobsError: 'Current openings could not be loaded.',
  },
  ar: {
    eyebrow: 'فصلك المهني الجديد يبدأ هنا',
    title: 'موهبتك تستحق',
    accent: 'مستقبلًا أكبر.',
    description:
      'اكتشف فرصًا مهنية مناسبة، وطوّر مهاراتك، وتواصل مع فرص تساعدك على التقدّم.',
    searchPlaceholder: 'المسمى الوظيفي أو كلمة مفتاحية',
    locationPlaceholder: 'المدينة أو الدولة',
    search: 'استكشف الوظائف',
    opportunities: 'اكتشف الفرص',
    opportunitiesText: 'اعثر على وظيفة تناسب طموحاتك.',
    learning: 'طوّر مهاراتك',
    learningText: 'تعلّم مهارات عملية يحتاجها سوق العمل.',
    growth: 'طوّر مسيرتك',
    growthText: 'اعرض مشاريعك وخبراتك بصورة احترافية.',
    footer: 'نربط المواهب بالفرص.',
    test: 'اختبار اتصال الخادم',
    connected: 'متصل',
    notConnected: 'غير متصل',
    connecting: 'جارٍ الاتصال...',
    initial: 'لم يتم الاتصال بعد',
    searchHint: 'سنربط البحث بالوظائف في مرحلة لاحقة.',
    experience: 'تجربة نكسورا',
    careers: '٠١ / المسارات المهنية',
    learningCategory: '٠٢ / التعلّم',
    future: '٠٣ / مستقبلك',
    development: 'حالة التطوير',
    connectionStatus: 'حالة اتصال نكسورا',
    unavailable: 'هذا القسم غير متاح بعد.',
    returnHome: 'العودة إلى الرئيسية',
    browseJobs: 'تصفّح الوظائف',
    browseLearning: 'تصفّح الدورات',
    visualLabel: 'آفاق مهنية جديدة',
    visualTitle: 'امنح خطوتك التالية مساحة.',
    latestJobs: 'أحدث الوظائف', viewAllJobs: 'عرض جميع الوظائف', latestJobsLoading: 'جارٍ تحميل الفرص المتاحة…',
    latestJobsEmpty: 'لا توجد وظائف منشورة متاحة حاليًا.', latestJobsError: 'تعذّر تحميل الوظائف المتاحة.',
  },
}

function App() {
  const { language, isArabic } = useLanguage()
  const [pathname, setPathname] = useState(window.location.pathname)
  const [heroImageFailed, setHeroImageFailed] = useState(false)
  const [keyword, setKeyword] = useState('')
  const [location, setLocation] = useState('')
  const [homeJobs, setHomeJobs] = useState([])
  const [homeJobsLoading, setHomeJobsLoading] = useState(true)
  const [homeJobsFailed, setHomeJobsFailed] = useState(false)
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const t = translations[language]
  useEffect(() => {
    const onPopState = () => setPathname(window.location.pathname)
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  useEffect(() => {
    if (pathname !== '/') return undefined
    let active = true
    listPublicJobs().then((jobs) => {
      if (active) {
        setHomeJobs(jobs.slice(0, 4))
        setHomeJobsFailed(false)
      }
    }).catch(() => {
      if (active) setHomeJobsFailed(true)
    }).finally(() => {
      if (active) setHomeJobsLoading(false)
    })
    return () => { active = false }
  }, [pathname])

  if (pathname === '/login') return <Login />
  if (pathname === '/register') return <Register />
  if (pathname === '/reset-password') return <PasswordReset />
  if (pathname === '/jobs') return <Jobs />
  const jobMatch = pathname.match(/^\/jobs\/([^/]+)$/)
  if (jobMatch) return <JobDetails id={decodeURIComponent(jobMatch[1])} />
  if (pathname === '/companies') return <Companies />
  const companyMatch = pathname.match(/^\/companies\/([^/]+)$/)
  if (companyMatch) return <CompanyDetails id={decodeURIComponent(companyMatch[1])} />
  if (pathname === '/learning') return <Learning />
  const courseMatch = pathname.match(/^\/learning\/([^/]+)$/)
  if (courseMatch) return <CourseDetails id={decodeURIComponent(courseMatch[1])} />
  if (pathname === '/profile') {
    return <ProtectedRoute language={language}><Profile /></ProtectedRoute>
  }
  if (pathname === '/skills') {
    return <ProtectedRoute language={language}><Skills /></ProtectedRoute>
  }
  if (pathname === '/applications') {
    return <ProtectedRoute language={language}><Applications /></ProtectedRoute>
  }
  if (pathname === '/saved-jobs') {
    return <ProtectedRoute language={language}><SavedJobs /></ProtectedRoute>
  }
  if (pathname === '/my-learning') {
    return <ProtectedRoute language={language}><MyLearning /></ProtectedRoute>
  }
  if (pathname === '/company-dashboard') {
    return <ProtectedRoute language={language}><CompanyDashboard /></ProtectedRoute>
  }
  if (pathname === '/admin-dashboard') {
    return <ProtectedRoute language={language}><AdminDashboard /></ProtectedRoute>
  }
  if (pathname === '/career-assistant') {
    return <ProtectedRoute language={language}><CareerAssistant /></ProtectedRoute>
  }
  if (pathname === '/projects') return <ProtectedRoute language={language}><Projects /></ProtectedRoute>
  if (pathname === '/notifications') return <ProtectedRoute language={language}><Notifications /></ProtectedRoute>

  const privatePaths = new Set([
    '/profile', '/applications', '/saved-jobs', '/my-learning', '/projects',
    '/company-dashboard', '/admin-dashboard', '/career-assistant',
  ])
  if (privatePaths.has(pathname)) {
    return (
      <ProtectedRoute language={language}>
        <main className="auth-page" dir={isArabic ? 'rtl' : 'ltr'}>
          <p>{t.unavailable}</p>
          <nav className="auth-switch" aria-label={isArabic ? 'روابط التصفّح' : 'Browse'}>
            <a href="/">{t.returnHome}</a>{' · '}
            <a href="/jobs">{t.browseJobs}</a>{' · '}
            <a href="/learning">{t.browseLearning}</a>
          </nav>
        </main>
      </ProtectedRoute>
    )
  }

  if (pathname !== '/') {
    return (
      <main className="not-found" dir={isArabic ? 'rtl' : 'ltr'}>
        <p className="section-kicker">404</p>
        <h1>{isArabic ? 'الصفحة غير موجودة' : 'Page not found'}</h1>
        <a className="primary-button" href="/">{isArabic ? 'العودة إلى الرئيسية' : 'Back to home'}</a>
      </main>
    )
  }

  async function testConnection() {
    setLoading(true)
    setError('')
    setMessage(t.connecting)

    try {
      const data = await apiRequest('/api/health')

      if (!data.success) {
        throw new Error('Backend returned an unsuccessful response')
      }

      setMessage(data.message || t.connected)
    } catch (err) {
      console.error('Nexora connection error:', err)
      setMessage(t.notConnected)
      setError(err.message || 'Connection failed')
    } finally {
      setLoading(false)
    }
  }

  function handleSearch(event) {
    event.preventDefault()
    const params = new URLSearchParams()
    if (keyword.trim()) params.set('keyword', keyword.trim())
    if (location.trim()) params.set('location', location.trim())
    window.location.href = `/jobs${params.size ? `?${params.toString()}` : ''}`
  }

  return (
    <div className="site-shell" dir={isArabic ? 'rtl' : 'ltr'}>
      <Navbar />

      <main>
        <section className="hero" id="home">
          <div className="hero-copy">
            <div className="eyebrow">
              <span className="eyebrow-dot" />
              {t.eyebrow}
            </div>

            <h1>
              {t.title}
              <br />
              <span>{t.accent}</span>
            </h1>

            <p className="hero-description">{t.description}</p>

            <form className="search-panel" onSubmit={handleSearch}>
              <label className="search-field">
                <span className="field-icon" aria-hidden="true">⌕</span>
                <span className="field-content">
                  <span className="field-label">
                    {isArabic ? 'الوظيفة أو المهارة' : 'Job or skill'}
                  </span>
                  <input
                    value={keyword}
                    onChange={(event) => setKeyword(event.target.value)}
                    placeholder={t.searchPlaceholder}
                    aria-label={t.searchPlaceholder}
                  />
                </span>
              </label>

              <label className="search-field location-field">
                <span className="field-icon" aria-hidden="true">⌖</span>
                <span className="field-content">
                  <span className="field-label">
                    {isArabic ? 'الموقع' : 'Location'}
                  </span>
                  <input
                    value={location}
                    onChange={(event) => setLocation(event.target.value)}
                    placeholder={t.locationPlaceholder}
                    aria-label={t.locationPlaceholder}
                  />
                </span>
              </label>

              <button className="primary-button search-button" type="submit">
                {t.search}
                <span aria-hidden="true">{isArabic ? '←' : '→'}</span>
              </button>
            </form>

            <p className="search-hint">{t.searchHint}</p>
          </div>

          <figure className="hero-visual">
            {!heroImageFailed && <img src="https://images.unsplash.com/photo-1758598304540-1ac6fd7d477b?auto=format&fit=crop&fm=jpg&ixlib=rb-4.1.0&q=82&w=1600" alt="" className="hero-photo" fetchPriority="high" referrerPolicy="no-referrer" onError={() => setHeroImageFailed(true)} />}
            <figcaption className="hero-visual-caption">
              <span className="hero-visual-label"><span aria-hidden="true" />{t.visualLabel}</span>
              <strong>{t.visualTitle}</strong>
              <span className="hero-visual-brand">NEXORA <a href="https://unsplash.com/photos/woman-working-on-laptop-at-office-desk-xzgsTWQ28hE" target="_blank" rel="noreferrer">Photo by Vitaly Gariev · Unsplash</a></span>
            </figcaption>
          </figure>
        </section>

        <section className="latest-jobs-section" aria-labelledby="latest-jobs-title">
          <div className="latest-jobs-heading">
            <div><span className="section-kicker">NEXORA / CAREERS</span><h2 id="latest-jobs-title">{t.latestJobs}</h2></div>
            <a href="/jobs">{t.viewAllJobs} <span aria-hidden="true">{isArabic ? '←' : '→'}</span></a>
          </div>
          {homeJobsLoading ? <p className="latest-jobs-state" role="status">{t.latestJobsLoading}</p>
            : homeJobsFailed ? <p className="latest-jobs-state" role="alert">{t.latestJobsError}</p>
              : homeJobs.length === 0 ? <p className="latest-jobs-state">{t.latestJobsEmpty}</p>
                : <div className="latest-jobs-grid">{homeJobs.map((job) => {
                  const company = Array.isArray(job.companies) ? job.companies[0] : job.companies
                  return <a className="latest-job-card" href={`/jobs/${encodeURIComponent(job.id)}`} key={job.id}>
                    <div className="latest-job-card-heading"><CompanyLogo name={company?.name || 'Company'} logoUrl={company?.logo_url} size="small" /><span><h3>{job.title}</h3><span className="latest-job-company">{company?.name || 'Company'}</span></span></div>
                    <div className="latest-job-meta">
                      {jobLocationOf(job) && <span>{jobLocationOf(job)}</span>}
                      {job.workplace_type && <span>{String(job.workplace_type).replaceAll('_', ' ')}</span>}
                      {job.employment_type && <span>{String(job.employment_type).replaceAll('_', ' ')}</span>}
                    </div>
                  </a>
                })}</div>}
        </section>

        <section className="feature-section" id="opportunities">
          <div className="section-heading">
            <div>
              <span className="section-kicker">{t.experience}</span>
              <h2>
                {isArabic
                  ? 'كل ما تحتاجه لتتقدّم'
                  : 'Everything you need to move forward'}
              </h2>
            </div>
          </div>

          <div className="feature-grid">
            <article className="feature-card" id="companies">
              <div className="feature-icon icon-blue">↗</div>
              <span className="feature-number">{t.careers}</span>
              <h3>{t.opportunities}</h3>
              <p>{t.opportunitiesText}</p>
              <a className="feature-card-action" href="/jobs">{isArabic ? 'تصفّح الوظائف' : 'Browse jobs'}</a>
            </article>

            <article className="feature-card" id="learning">
              <div className="feature-icon icon-purple">✳</div>
              <span className="feature-number">{t.learningCategory}</span>
              <h3>{t.learning}</h3>
              <p>{t.learningText}</p>
              <a className="feature-card-action" href="/learning">{isArabic ? 'استكشف الدورات' : 'Explore courses'}</a>
            </article>

            <article className="feature-card">
              <div className="feature-icon icon-green">↗</div>
              <span className="feature-number">{t.future}</span>
              <h3>{t.growth}</h3>
              <p>{t.growthText}</p>
              <a className="feature-card-action" href="/profile">{isArabic ? 'أنشئ ملفك الشخصي' : 'Build your profile'}</a>
            </article>
          </div>
        </section>

        <section className="connection-section">
          <div>
            <span className="section-kicker">{t.development}</span>
            <h2>
              {t.connectionStatus}
            </h2>
            <p>{message || t.initial}</p>
            {error && <p className="error-message">{error}</p>}
          </div>

          <button
            className="primary-button"
            onClick={testConnection}
            disabled={loading}
          >
            {loading ? t.connecting : t.test}
          </button>
        </section>
      </main>

      <footer className="footer">
        <a className="brand footer-brand" href="#home">
          <span className="brand-mark">N</span>
          <span>
            Nexora<span className="brand-dot">.</span>
          </span>
        </a>
        <p>{t.footer}</p>
      </footer>
    </div>
  )
}

export default App
