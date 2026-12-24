import { useEffect, useState } from 'react'
import UserWorkspace from '../components/UserWorkspace'
import CompanyLogo from '../components/CompanyLogo'
import { useAuth } from '../context/auth-context'
import { useLanguage } from '../context/language-context'
import { isAuthRequiredError, listMySavedJobs, unsaveJob } from '../services/savedJobs'

const copy = {
  en: {
    title: 'Saved jobs', intro: 'Keep track of roles you may want to revisit.', loading: 'Loading saved jobs…',
    empty: 'You have not saved any jobs yet.', retry: 'Try again', remove: 'Remove saved job', removing: 'Removing…',
    unavailable: 'This job is no longer publicly listed.', company: 'Company', open: 'View job',
    loadError: 'Could not load your saved jobs.', updateError: 'Could not remove this saved job.',
  },
  ar: {
    title: 'الوظائف المحفوظة', intro: 'احتفظ بالوظائف التي تريد الرجوع إليها لاحقًا.', loading: 'جارٍ تحميل الوظائف المحفوظة…',
    empty: 'لم تحفظ أي وظيفة بعد.', retry: 'أعد المحاولة', remove: 'إزالة الوظيفة المحفوظة', removing: 'جارٍ الإزالة…',
    unavailable: 'لم تعد هذه الوظيفة منشورة للعامة.', company: 'الشركة', open: 'عرض الوظيفة',
    loadError: 'تعذر تحميل الوظائف المحفوظة.', updateError: 'تعذر إزالة الوظيفة المحفوظة.',
  },
}

function SavedJobs() {
  const { language } = useLanguage()
  const { user } = useAuth()
  const t = copy[language]
  const [savedJobs, setSavedJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState(null)

  function formatJobType(value) {
    const normalized = String(value ?? '').trim().toLowerCase().replaceAll('_', ' ')
    const labels = language === 'ar'
      ? { remote: 'عن بُعد', hybrid: 'هجين', onsite: 'من مقر العمل', 'full time': 'دوام كامل', 'part time': 'دوام جزئي', internship: 'تدريب', contract: 'عقد', volunteer: 'تطوع' }
      : { remote: 'Remote', hybrid: 'Hybrid', onsite: 'On-site', 'full time': 'Full-time', 'part time': 'Part-time', internship: 'Internship', contract: 'Contract', volunteer: 'Volunteer' }
    return labels[normalized] || normalized
  }

  async function loadSavedJobs() {
    setLoading(true)
    setError('')
    try {
      setSavedJobs(await listMySavedJobs())
    } catch (err) {
      if (isAuthRequiredError(err)) {
        const returnTo = `${window.location.pathname}${window.location.search}`
        window.location.assign(`/login?authRequired=1&returnTo=${encodeURIComponent(returnTo)}`)
      } else setError(t.loadError)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    listMySavedJobs().then((rows) => {
      if (active) setSavedJobs(rows)
    }).catch((err) => {
      if (!active) return
      if (isAuthRequiredError(err)) {
        const returnTo = `${window.location.pathname}${window.location.search}`
        window.location.assign(`/login?authRequired=1&returnTo=${encodeURIComponent(returnTo)}`)
      } else setError(t.loadError)
    }).finally(() => {
      if (active) setLoading(false)
    })
    return () => { active = false }
  }, [t.loadError, user?.id])

  async function handleRemove(jobId) {
    setBusyId(jobId)
    setError('')
    try {
      await unsaveJob(jobId)
      setSavedJobs((current) => current.filter((item) => String(item.jobId) !== String(jobId)))
    } catch (err) {
      if (isAuthRequiredError(err)) {
        const returnTo = `${window.location.pathname}${window.location.search}`
        window.location.assign(`/login?authRequired=1&returnTo=${encodeURIComponent(returnTo)}`)
      } else setError(t.updateError)
    } finally {
      setBusyId(null)
    }
  }

  return (
    <UserWorkspace>
      <main className="listing-page saved-jobs-page">
        <header className="listing-heading">
          <span className="section-kicker">NEXORA / CAREERS</span>
          <h1>{t.title}</h1>
          <p>{t.intro}</p>
        </header>
        {loading && <p className="listing-empty" role="status">{t.loading}</p>}
        {!loading && error && <div className="listing-error" role="alert"><p>{error}</p><button className="secondary-button" type="button" onClick={loadSavedJobs}>{t.retry}</button></div>}
        {!loading && !error && savedJobs.length === 0 && <p className="listing-empty">{t.empty}</p>}
        {!loading && !error && savedJobs.length > 0 && (
          <div className="job-grid">
            {savedJobs.map(({ jobId, job }) => {
              const company = Array.isArray(job?.companies) ? job.companies[0] : job?.companies
              return (
                <article className="job-card saved-job-card" key={jobId}>
                  <div className="job-company"><CompanyLogo name={company?.name || t.company} logoUrl={company?.logo_url} size="small" /><span>{company?.name || t.company}</span></div>
                  <h2>{job?.title || t.unavailable}</h2>
                  {job && <p className="job-location">{[job.city, job.country].filter(Boolean).join(', ') || '—'}</p>}
                  {job && (job.employment_type || job.workplace_type) && <div className="job-card-meta saved-job-meta">{job.workplace_type && <span className="job-badge">{formatJobType(job.workplace_type)}</span>}{job.employment_type && <span className="job-badge">{formatJobType(job.employment_type)}</span>}</div>}
                  <div className="saved-job-actions">
                    {job && <a className="primary-button" href={`/jobs/${encodeURIComponent(jobId)}`}>{t.open}</a>}
                    <button className="secondary-button" type="button" disabled={busyId === jobId} onClick={() => handleRemove(jobId)}>{busyId === jobId ? t.removing : t.remove}</button>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </main>
    </UserWorkspace>
  )
}

export default SavedJobs
