import { useEffect, useState } from 'react'
import Navbar from '../components/Navbar'
import CompanyLogo from '../components/CompanyLogo'
import SaveJobButton from '../components/SaveJobButton'
import { useAuth } from '../context/auth-context'
import { useLanguage } from '../context/language-context'
import { getPublicJob } from '../services/jobs'
import { getMyApplicationForJob, submitApplication } from '../services/applications'
import { isAuthRequiredError, isMyJobSaved, saveJob, unsaveJob } from '../services/savedJobs'
import { jobLocationOf } from '../utils/jobFilters'

const copy = {
  en: {
    loading: 'Loading job…', unavailable: 'This job is unavailable.', retry: 'Try again', back: 'All jobs',
    company: 'Company', approvedCompany: 'Approved company', viewCompany: 'View company profile', location: 'Location', type: 'Employment type', apply: 'Apply internally',
    coverLetter: 'Cover letter (optional)', submit: 'Submit application', submitting: 'Submitting…',
    signIn: 'Sign in to apply', alreadyApplied: 'You have applied for this job.',
    applicationError: 'Could not check your application.', applicationSuccess: 'Your application was submitted.', saveError: 'Could not update saved jobs.',
  },
  ar: {
    loading: 'جارٍ تحميل الوظيفة…', unavailable: 'هذه الوظيفة غير متاحة.', retry: 'أعد المحاولة', back: 'كل الوظائف',
    company: 'الشركة', approvedCompany: 'شركة معتمدة', viewCompany: 'عرض ملف الشركة', location: 'الموقع', type: 'نوع الوظيفة', apply: 'التقديم عبر Nexora',
    coverLetter: 'رسالة التقديم (اختيارية)', submit: 'إرسال الطلب', submitting: 'جارٍ الإرسال…',
    signIn: 'سجّل الدخول للتقديم', alreadyApplied: 'لقد تقدّمت لهذه الوظيفة.',
    applicationError: 'تعذّر التحقق من طلبك.', applicationSuccess: 'تم إرسال طلبك.',
  },
}

function safeApplicationUrl(value) {
  try {
    const url = new URL(value)
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) return ''
    return url.href
  } catch {
    return ''
  }
}

function JobDetails({ id }) {
  const { language, isArabic } = useLanguage()
  const { user, loading: authLoading } = useAuth()
  const t = copy[language]
  const [job, setJob] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [application, setApplication] = useState(null)
  const [applicationCheckedKey, setApplicationCheckedKey] = useState('')
  const [applicationBusy, setApplicationBusy] = useState(false)
  const [coverLetter, setCoverLetter] = useState('')
  const [applicationMessage, setApplicationMessage] = useState('')
  const [applicationError, setApplicationError] = useState('')
  const [saved, setSaved] = useState(false)
  const [savedOwnerId, setSavedOwnerId] = useState('')
  const [savedBusy, setSavedBusy] = useState(false)
  const [savedError, setSavedError] = useState('')

  async function loadJob() {
    setLoading(true)
    setError('')
    try { setJob(await getPublicJob(id)) } catch (err) { setError(err.message) } finally { setLoading(false) }
  }

  useEffect(() => {
    let active = true
    getPublicJob(id).then((data) => {
      if (active) setJob(data)
    }).catch((err) => {
      if (active) setError(err.message || 'Could not load this job.')
    }).finally(() => {
      if (active) setLoading(false)
    })
    return () => { active = false }
  }, [id])

  useEffect(() => {
    if (authLoading || !user || !job) return undefined
    let active = true
    getMyApplicationForJob(id).then((result) => {
      if (active) {
        setApplicationError('')
        setApplication(result)
      }
    }).catch((err) => {
      if (active) setApplicationError(err.message || t.applicationError)
    }).finally(() => {
      if (active) setApplicationCheckedKey(`${user.id}:${id}`)
    })
    return () => { active = false }
  }, [authLoading, user, job, id, t.applicationError])

  useEffect(() => {
    if (authLoading || !user || !job) return undefined
    let active = true
    isMyJobSaved(id).then((isSaved) => {
      if (active) {
        setSaved(isSaved)
        setSavedOwnerId(user.id)
        setSavedError('')
      }
    }).catch((err) => {
      if (!active) return
      if (isAuthRequiredError(err)) {
        const returnTo = `${window.location.pathname}${window.location.search}`
        window.location.assign(`/login?authRequired=1&returnTo=${encodeURIComponent(returnTo)}`)
      } else setSavedError(isArabic ? 'تعذر تحديث الوظائف المحفوظة.' : t.saveError)
    })
    return () => { active = false }
  }, [authLoading, user, job, id, isArabic, t.saveError])

  async function handleSavedToggle(jobId) {
    if (!user) return
    const currentlySaved = savedOwnerId === user.id && saved
    setSavedBusy(true)
    setSavedError('')
    try {
      if (currentlySaved) await unsaveJob(jobId)
      else await saveJob(jobId)
      setSaved(!currentlySaved)
      setSavedOwnerId(user.id)
    } catch (err) {
      if (isAuthRequiredError(err)) {
        const returnTo = `${window.location.pathname}${window.location.search}`
        window.location.assign(`/login?authRequired=1&returnTo=${encodeURIComponent(returnTo)}`)
      } else setSavedError(isArabic ? 'تعذر تحديث الوظائف المحفوظة.' : t.saveError)
    } finally {
      setSavedBusy(false)
    }
  }

  async function handleApplicationSubmit(event) {
    event.preventDefault()
    setApplicationBusy(true)
    setApplicationError('')
    setApplicationMessage('')
    try {
      const result = await submitApplication({ jobId: id, coverLetter })
      setApplication(result)
      setApplicationCheckedKey(`${user.id}:${id}`)
      setApplicationMessage(t.applicationSuccess)
    } catch (err) {
      setApplicationError(err.message === 'You have already applied for this job.' ? t.alreadyApplied : t.applicationError)
    } finally {
      setApplicationBusy(false)
    }
  }

  const companyValue = Array.isArray(job?.companies) ? job.companies[0] : job?.companies
  const applicationUrl = safeApplicationUrl(job?.application_url)
  const currentApplication = application && String(application.job_id) === String(id) && application.applicant_id === user?.id ? application : null
  const checkingApplication = Boolean(user && applicationCheckedKey !== `${user.id}:${id}`)

  return (
    <div className="site-shell" dir={isArabic ? 'rtl' : 'ltr'}>
      <Navbar />
      <main className="listing-page">
        <a className="text-link" href="/jobs">← {t.back}</a>
        {loading ? <p className="listing-empty" role="status">{t.loading}</p> : error ? (
          <div className="listing-error" role="alert"><p>{error}</p><button className="secondary-button" onClick={loadJob}>{t.retry}</button></div>
        ) : !job ? <p className="listing-empty">{t.unavailable}</p> : (
          <div className="job-detail-layout">
          <article className="job-detail-card">
            <div className="job-detail-heading"><CompanyLogo name={companyValue?.name || t.company} logoUrl={companyValue?.logo_url} /><div><span className="section-kicker">{companyValue?.name || t.company}</span><h1>{job.title}</h1></div></div>
            <SaveJobButton jobId={job.id} saved={savedOwnerId === user?.id && saved} busy={savedBusy} checking={Boolean(user && savedOwnerId !== user.id && !savedError)} onToggle={handleSavedToggle} language={language} />
            {savedError && <p className="form-error" role="alert">{savedError}</p>}
            <dl className="job-detail-meta">
              <div><dt>{t.company}</dt><dd>{companyValue?.name || '—'}</dd></div>
              <div><dt>{t.location}</dt><dd>{jobLocationOf(job) || '—'}</dd></div>
              <div><dt>{t.type}</dt><dd>{job.employment_type ? String(job.employment_type).replaceAll('_', ' ') : '—'}</dd></div>
            </dl>
            {job.description && <div className="job-description">{job.description}</div>}
            <section className="application-panel" aria-label={t.apply}>
              <h2>{t.apply}</h2>
              {!user && !authLoading && <a className="primary-button" href={`/login?returnTo=${encodeURIComponent(window.location.pathname)}`}>{t.signIn}</a>}
              {authLoading && <p role="status">{t.loading}</p>}
              {user && checkingApplication && <p role="status">{t.loading}</p>}
              {user && currentApplication && <p className="form-success" role="status">{t.alreadyApplied} <span className="application-status">{currentApplication.status}</span></p>}
              {user && !currentApplication && !checkingApplication && (
                <form className="account-form application-form" onSubmit={handleApplicationSubmit}>
                  <label>{t.coverLetter}<textarea rows="5" maxLength="10000" value={coverLetter} onChange={(event) => setCoverLetter(event.target.value)} /></label>
                  <p className="application-note">{isArabic ? 'السيرة الذاتية غير مطلوبة حاليًا.' : 'A resume is not required at this time.'}</p>
                  <button className="primary-button" type="submit" disabled={applicationBusy}>{applicationBusy ? t.submitting : t.submit}</button>
                </form>
              )}
              {applicationError && <p className="form-error" role="alert">{applicationError}</p>}
              {applicationMessage && <p className="form-success" role="status">{applicationMessage}</p>}
            </section>
            {applicationUrl && <a className="secondary-button external-application-link" href={applicationUrl} target="_blank" rel="noopener noreferrer">{isArabic ? 'التقديم لدى جهة العمل' : 'Apply on company site'}</a>}
          </article>
          <aside className="job-company-sidebar">
            <CompanyLogo name={companyValue?.name || t.company} logoUrl={companyValue?.logo_url} size="large" />
            <h2>{companyValue?.name || t.company}</h2>
            <p>{t.approvedCompany}</p>
            {job.company_id && <a className="primary-button" href={`/companies/${encodeURIComponent(job.company_id)}`}>{t.viewCompany}</a>}
          </aside>
          </div>
        )}
      </main>
    </div>
  )
}

export default JobDetails
