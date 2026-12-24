import { useCallback, useEffect, useState } from 'react'
import Navbar from '../components/Navbar'
import CompanyLogo from '../components/CompanyLogo'
import careerStudioImage from '../assets/nexora-career-studio.webp'
import learningEditorialImage from '../assets/learning-editorial.jpg'
import { useLanguage } from '../context/language-context'
import { apiRequest } from '../services/api'
import { listPublicCourses } from '../services/courses'
import { listPublicJobs } from '../services/jobs'
import { jobLocationOf } from '../utils/jobFilters'
import './home-page.css'

const copy = {
  en: {
    eyebrow: 'A clearer way forward',
    title: <>Find your next<br /><span>way forward.</span></>,
    description: 'Discover meaningful work, build practical skills, and move your career with one connected platform.',
    keyword: 'Job title, skill, or company', location: 'City or country', search: 'Find opportunities',
    exploreJobs: 'Explore jobs', exploreLearning: 'Explore learning',
    trustNote: 'Real opportunities. Published courses. Your next step.',
    studioLabel: 'THE NEXORA CAREER STUDIO', studioTitle: 'Work, learn, move forward.',
    studioCopy: 'Everything you need to make your next career move with confidence.',
    stageJobs: 'Discover', stageJobsText: 'Explore current opportunities',
    stageLearning: 'Develop', stageLearningText: 'Build skills for what is next',
    stageCompanies: 'Connect', stageCompaniesText: 'Meet approved companies',
    assistantKicker: 'NEXORA CAREER ASSISTANT', assistantTitle: 'A better question can change your next move.',
    assistantDescription: 'Bring a job description, skills list, or career question. The assistant works only with the context you choose to share.',
    assistantAction: 'Explore Career Assistant', assistantPrivacy: 'You stay in control of what you share.',
    footerExplore: 'Explore', footerAssistant: 'Career Assistant',
    jobsEyebrow: 'OPEN DOORS', jobsTitle: 'Opportunities, from real companies', jobsAll: 'All open roles',
    jobsLoading: 'Loading published opportunities…', jobsEmpty: 'No published openings are available right now.',
    jobsError: 'We could not load current openings.', retry: 'Try again',
    coursesEyebrow: 'MAKE YOUR NEXT MOVE', coursesTitle: 'Learn with purpose', coursesAll: 'All courses',
    coursesIntro: 'Build the skills that help turn your next ambition into a practical plan.',
    coursesLoading: 'Loading published courses…', coursesEmpty: 'No published courses are available right now.',
    coursesError: 'We could not load courses.', viewCourse: 'Explore course',
    level: 'Level', language: 'Language',
    statusTitle: 'Platform connection', statusIntro: 'Check whether the Nexora API is responding.',
    statusButton: 'Check connection', connecting: 'Checking…', connected: 'Nexora API is responding.',
    notConnected: 'The API could not be reached. Please try again later.', footer: 'Connecting talent with opportunity.',
    locationFallback: 'Location not specified', remote: 'Remote', hybrid: 'Hybrid', onsite: 'On-site',
  },
  ar: {
    eyebrow: 'طريق أوضح إلى خطوتك التالية',
    title: <>اكتشف خطوتك<br /><span>المهنية القادمة.</span></>,
    description: 'اكتشف فرصًا حقيقية، وطوّر مهارات عملية، وحرّك مسيرتك المهنية عبر منصة واحدة مترابطة.',
    keyword: 'المسمى الوظيفي أو المهارة أو الشركة', location: 'المدينة أو الدولة', search: 'اعثر على الفرص',
    exploreJobs: 'استكشف الوظائف', exploreLearning: 'استكشف التعلّم',
    trustNote: 'فرص فعلية. دورات منشورة. خطوتك القادمة.',
    studioLabel: 'مساحة نكسورا المهنية', studioTitle: 'اعمل، تعلّم، وتقدّم.',
    studioCopy: 'كل ما تحتاجه لتخطو خطوتك المهنية التالية بثقة.',
    stageJobs: 'اكتشف', stageJobsText: 'تصفّح الفرص المتاحة حاليًا',
    stageLearning: 'طوّر', stageLearningText: 'ابنِ مهاراتك للمرحلة التالية',
    stageCompanies: 'تواصل', stageCompaniesText: 'تعرّف إلى الشركات المعتمدة',
    assistantKicker: 'المساعد المهني من نكسورا', assistantTitle: 'السؤال الأفضل قد يغيّر خطوتك القادمة.',
    assistantDescription: 'أدخل وصف وظيفة أو قائمة مهارات أو سؤالًا مهنيًا. يعمل المساعد فقط على السياق الذي تختار مشاركته.',
    assistantAction: 'استكشف المساعد المهني', assistantPrivacy: 'أنت تتحكم بالمعلومات التي تشاركها.',
    footerExplore: 'استكشف', footerAssistant: 'المساعد المهني',
    jobsEyebrow: 'أبواب جديدة', jobsTitle: 'فرص من شركات حقيقية', jobsAll: 'كل الوظائف المتاحة',
    jobsLoading: 'جارٍ تحميل الوظائف المنشورة…', jobsEmpty: 'لا توجد وظائف منشورة متاحة حاليًا.',
    jobsError: 'تعذّر تحميل الوظائف حاليًا.', retry: 'أعد المحاولة',
    coursesEyebrow: 'خطوتك التالية تبدأ هنا', coursesTitle: 'تعلّم لهدف واضح', coursesAll: 'كل الدورات',
    coursesIntro: 'طوّر المهارات التي تحوّل طموحك القادم إلى خطة عملية.',
    coursesLoading: 'جارٍ تحميل الدورات المنشورة…', coursesEmpty: 'لا توجد دورات منشورة متاحة حاليًا.',
    coursesError: 'تعذّر تحميل الدورات.', viewCourse: 'استكشف الدورة',
    level: 'المستوى', language: 'اللغة',
    statusTitle: 'اتصال المنصة', statusIntro: 'تحقق من استجابة واجهة Nexora البرمجية.',
    statusButton: 'فحص الاتصال', connecting: 'جارٍ الفحص…', connected: 'واجهة Nexora البرمجية تستجيب.',
    notConnected: 'تعذّر الاتصال بالخادم. حاول مرة أخرى لاحقًا.', footer: 'نربط المواهب بالفرص.',
    locationFallback: 'الموقع غير محدد', remote: 'عن بُعد', hybrid: 'هجين', onsite: 'من مقر العمل',
  },
}

function displayValue(value, language) {
  if (!value) return ''
  const normalized = String(value).toLowerCase().replaceAll('_', ' ')
  const known = language === 'ar'
    ? { remote: 'عن بُعد', hybrid: 'هجين', onsite: 'من مقر العمل', beginner: 'مبتدئ', intermediate: 'متوسط', advanced: 'متقدم', expert: 'خبير', en: 'الإنجليزية', english: 'الإنجليزية', ar: 'العربية', arabic: 'العربية' }
    : { remote: 'Remote', hybrid: 'Hybrid', onsite: 'On-site', beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced', expert: 'Expert', en: 'English', english: 'English', ar: 'Arabic', arabic: 'Arabic' }
  return known[normalized] || String(value).replaceAll('_', ' ')
}

function StatePanel({ state, loading, error, empty, retry, onRetry }) {
  const loadingState = state === 'loading'
  const hasError = state === 'error'
  return (
    <div className={`home-state-panel${hasError ? ' is-error' : ''}`} role={loadingState ? 'status' : hasError ? 'alert' : undefined}>
      <span className="home-state-symbol" aria-hidden="true">{loadingState ? '◌' : hasError ? '!' : '↗'}</span>
      <div><strong>{loadingState ? loading : hasError ? error : empty}</strong>{hasError && <button type="button" onClick={onRetry}>{retry.label}</button>}</div>
    </div>
  )
}

function HomePage() {
  const { language, isArabic } = useLanguage()
  const t = copy[language]
  const [keyword, setKeyword] = useState('')
  const [location, setLocation] = useState('')
  const [jobs, setJobs] = useState([])
  const [courses, setCourses] = useState([])
  const [jobsState, setJobsState] = useState('loading')
  const [coursesState, setCoursesState] = useState('loading')
  const [healthState, setHealthState] = useState('idle')

  const loadJobs = useCallback(async () => {
    setJobsState('loading')
    try {
      setJobs((await listPublicJobs()).slice(0, 4))
      setJobsState('ready')
    } catch {
      setJobsState('error')
    }
  }, [])

  const loadCourses = useCallback(async () => {
    setCoursesState('loading')
    try {
      setCourses((await listPublicCourses()).slice(0, 3))
      setCoursesState('ready')
    } catch {
      setCoursesState('error')
    }
  }, [])

  useEffect(() => {
    let active = true
    Promise.resolve().then(() => listPublicJobs()).then((rows) => {
      if (active) { setJobs(rows.slice(0, 4)); setJobsState('ready') }
    }).catch(() => { if (active) setJobsState('error') })
    Promise.resolve().then(() => listPublicCourses()).then((rows) => {
      if (active) { setCourses(rows.slice(0, 3)); setCoursesState('ready') }
    }).catch(() => { if (active) setCoursesState('error') })
    return () => { active = false }
  }, [])

  function handleSearch(event) {
    event.preventDefault()
    const params = new URLSearchParams()
    if (keyword.trim()) params.set('keyword', keyword.trim())
    if (location.trim()) params.set('location', location.trim())
    window.location.href = `/jobs${params.size ? `?${params.toString()}` : ''}`
  }

  async function checkHealth() {
    setHealthState('loading')
    try {
      const result = await apiRequest('/api/health')
      if (!result.success) throw new Error('Health check failed')
      setHealthState('success')
    } catch {
      setHealthState('error')
    }
  }

  const direction = isArabic ? '←' : '→'
  const retry = { label: t.retry }

  return (
    <div className="site-shell home-page" dir={isArabic ? 'rtl' : 'ltr'}>
      <Navbar />
      <main>
        <section className="home-hero" id="home">
          <img src={careerStudioImage} alt="" className="home-hero-image" fetchPriority="high" />
          <div className="home-hero-shade" aria-hidden="true" />
          <span className="home-hero-grid" aria-hidden="true" />
          <div className="home-hero-copy">
            <p className="home-eyebrow"><span aria-hidden="true" />{t.eyebrow}</p>
            <h1>{t.title}</h1>
            <p className="home-hero-description">{t.description}</p>
            <form className="home-search" onSubmit={handleSearch}>
              <label className="home-search-field">
                <span aria-hidden="true" className="home-search-icon">⌕</span>
                <span className="home-search-input-wrap"><span>{isArabic ? 'المسمى أو المجال' : 'Role or field'}</span><input value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder={t.keyword} aria-label={t.keyword} /></span>
              </label>
              <label className="home-search-field home-location-field">
                <span aria-hidden="true" className="home-search-icon">⌖</span>
                <span className="home-search-input-wrap"><span>{isArabic ? 'الموقع' : 'Location'}</span><input value={location} onChange={(event) => setLocation(event.target.value)} placeholder={t.location} aria-label={t.location} /></span>
              </label>
              <button className="primary-button home-search-button" type="submit">{t.search}<span aria-hidden="true">{direction}</span></button>
            </form>
            <div className="home-hero-bottom">
              <p className="home-trust-note"><span aria-hidden="true">✦</span>{t.trustNote}</p>
              <div className="home-hero-links"><a className="home-text-link" href="/jobs">{t.exploreJobs}<span aria-hidden="true">{direction}</span></a><a className="home-text-link home-text-link-muted" href="/learning">{t.exploreLearning}<span aria-hidden="true">{direction}</span></a></div>
            </div>
          </div>
          <aside className="home-hero-aside">
            <div className="home-studio-label"><span aria-hidden="true">N</span><span>{t.studioLabel}</span></div>
            <div className="home-studio-orbit" aria-hidden="true"><i /><i /><b>↗</b></div>
            <div className="home-studio-caption"><span>{isArabic ? 'منصة مهنية مترابطة' : 'A connected career platform'}</span><strong>{t.studioTitle}</strong><p>{t.studioCopy}</p></div>
          </aside>
        </section>

        <nav className="home-career-track" aria-label={isArabic ? 'خطواتك المهنية' : 'Career steps'}>
          <a href="/jobs"><span className="home-track-icon" aria-hidden="true">⌕</span><span><strong>{t.stageJobs}</strong><small>{t.stageJobsText}</small></span><b aria-hidden="true">{direction}</b></a>
          <span className="home-track-connector" aria-hidden="true" />
          <a href="/learning"><span className="home-track-icon" aria-hidden="true">✳</span><span><strong>{t.stageLearning}</strong><small>{t.stageLearningText}</small></span><b aria-hidden="true">{direction}</b></a>
          <span className="home-track-connector" aria-hidden="true" />
          <a href="/companies"><span className="home-track-icon" aria-hidden="true">◇</span><span><strong>{t.stageCompanies}</strong><small>{t.stageCompaniesText}</small></span><b aria-hidden="true">{direction}</b></a>
        </nav>

        <section className="home-jobs-section" aria-labelledby="home-jobs-title">
          <div className="home-section-heading"><div><p className="home-section-kicker">{t.jobsEyebrow}</p><h2 id="home-jobs-title">{t.jobsTitle}</h2></div><a className="home-view-all" href="/jobs">{t.jobsAll}<span aria-hidden="true">{direction}</span></a></div>
          {jobsState !== 'ready' || jobs.length === 0
            ? <StatePanel state={jobsState === 'ready' ? 'empty' : jobsState} loading={t.jobsLoading} error={t.jobsError} empty={t.jobsEmpty} retry={retry} onRetry={loadJobs} />
            : <div className="home-job-grid">{jobs.map((job) => {
              const company = Array.isArray(job.companies) ? job.companies[0] : job.companies
              const place = jobLocationOf(job)
              return <a className="home-job-card" href={`/jobs/${encodeURIComponent(job.id)}`} key={job.id}>
                <span className="home-job-card-top"><CompanyLogo name={company?.name || 'Company'} logoUrl={company?.logo_url} size="small" /><span className="home-card-arrow" aria-hidden="true">{direction}</span></span>
                <span className="home-job-title">{job.title}</span><span className="home-job-company">{company?.name || (isArabic ? 'الشركة' : 'Company')}</span>
                <span className="home-job-meta"><span>{place || t.locationFallback}</span>{job.workplace_type && <span>{displayValue(job.workplace_type, language)}</span>}{job.employment_type && <span>{displayValue(job.employment_type, language)}</span>}</span>
              </a>
            })}</div>}
        </section>

        <section className="home-learning-section" aria-labelledby="home-courses-title">
          <div className="home-learning-art"><img src={learningEditorialImage} alt="" loading="lazy" /><div className="home-learning-art-shade" /><div className="home-learning-art-copy"><span>{isArabic ? 'تعلّم بتركيز' : 'LEARN WITH INTENTION'}</span><strong>{t.coursesIntro}</strong></div></div>
          <div className="home-learning-content"><div className="home-section-heading"><div><p className="home-section-kicker">{t.coursesEyebrow}</p><h2 id="home-courses-title">{t.coursesTitle}</h2></div><a className="home-view-all" href="/learning">{t.coursesAll}<span aria-hidden="true">{direction}</span></a></div>
            {coursesState !== 'ready' || courses.length === 0
              ? <StatePanel state={coursesState === 'ready' ? 'empty' : coursesState} loading={t.coursesLoading} error={t.coursesError} empty={t.coursesEmpty} retry={{ label: t.retry }} onRetry={loadCourses} />
              : <div className="home-course-list">{courses.map((course) => (
                <a className="home-course-card" href={`/learning/${encodeURIComponent(course.id)}`} key={course.id}>
                  <span className="home-course-mark" aria-hidden="true">✳</span>
                  <span className="home-course-content">
                    <span className="home-course-tags">
                      {course.level && <span>{displayValue(course.level, language)}</span>}
                      {course.language && <span>{displayValue(course.language, language)}</span>}
                    </span>
                    <strong>{course.title}</strong>
                    {course.description && <span className="home-course-description">{course.description}</span>}
                  </span>
                  <span className="home-course-action" aria-hidden="true">{direction}</span>
                </a>
              ))}</div>}
          </div>
        </section>

        <section className="home-assistant-section" aria-labelledby="home-assistant-title">
          <div className="home-assistant-visual" aria-hidden="true"><span className="assistant-orbit assistant-orbit-one" /><span className="assistant-orbit assistant-orbit-two" /><span className="assistant-core">N</span><span className="assistant-signal assistant-signal-one">✦</span><span className="assistant-signal assistant-signal-two">⌁</span></div>
          <div className="home-assistant-copy"><p className="home-section-kicker">{t.assistantKicker}</p><h2 id="home-assistant-title">{t.assistantTitle}</h2><p>{t.assistantDescription}</p><a className="primary-button home-assistant-button" href="/career-assistant">{t.assistantAction}<span aria-hidden="true">{direction}</span></a><span className="home-assistant-privacy"><i aria-hidden="true">◈</i>{t.assistantPrivacy}</span></div>
          <span className="home-assistant-contour" aria-hidden="true" />
        </section>

        <details className="home-health-check"><summary>{t.statusTitle}</summary><div><p>{t.statusIntro}</p>{healthState === 'success' && <p className="home-health-success" role="status">{t.connected}</p>}{healthState === 'error' && <p className="home-health-error" role="alert">{t.notConnected}</p>}<button className="secondary-button" type="button" disabled={healthState === 'loading'} onClick={checkHealth}>{healthState === 'loading' ? t.connecting : t.statusButton}</button></div></details>
      </main>
      <footer className="home-footer"><a className="brand" href="/#home"><span className="brand-mark">N</span><span>Nexora<span className="brand-dot">.</span></span></a><p>{t.footer}</p><nav aria-label={t.footerExplore}><a href="/jobs">{t.exploreJobs}</a><a href="/learning">{t.exploreLearning}</a><a href="/companies">{t.stageCompanies}</a><a href="/career-assistant">{t.footerAssistant}</a></nav></footer>
    </div>
  )
}

export default HomePage
