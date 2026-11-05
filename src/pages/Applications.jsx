import { useCallback, useEffect, useState } from 'react'
import Navbar from '../components/Navbar'
import { useAuth } from '../context/auth-context'
import { useLanguage } from '../context/language-context'
import { getMyApplications, isAuthRequiredError, withdrawApplication } from '../services/applications'

const copy = {
  en: {
    title: 'My applications', intro: 'Track the status of your job applications.', loading: 'Loading applications…',
    empty: 'You have not applied to any jobs yet.', retry: 'Try again', job: 'Job', applied: 'Applied',
    status: 'Status', withdraw: 'Withdraw application', withdrawing: 'Withdrawing…', withdrawn: 'Application withdrawn.',
    statuses: { submitted: 'Submitted', reviewed: 'Reviewed', shortlisted: 'Shortlisted', accepted: 'Accepted', rejected: 'Rejected', withdrawn: 'Withdrawn' },
    loadError: 'Could not load your applications. Please try again.', withdrawError: 'Could not withdraw this application. It may no longer be eligible.',
  },
  ar: {
    title: 'طلباتي الوظيفية', intro: 'تابع حالات طلبات التوظيف التي أرسلتها.', loading: 'جارٍ تحميل الطلبات…',
    empty: 'لم تتقدم لأي وظيفة بعد.', retry: 'أعد المحاولة', job: 'الوظيفة', applied: 'تاريخ التقديم',
    status: 'الحالة', withdraw: 'سحب الطلب', withdrawing: 'جارٍ سحب الطلب…', withdrawn: 'تم سحب الطلب.',
    statuses: { submitted: 'تم الإرسال', reviewed: 'قيد المراجعة', shortlisted: 'ضمن القائمة المختصرة', accepted: 'مقبول', rejected: 'مرفوض', withdrawn: 'مسحوب' },
    loadError: 'تعذّر تحميل طلباتك. أعد المحاولة.', withdrawError: 'تعذّر سحب الطلب، فقد لا يكون مؤهلًا للسحب.',
  },
}

function Applications() {
  const { language, isArabic } = useLanguage()
  const { user } = useAuth()
  const t = copy[language]
  const [applications, setApplications] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [busyId, setBusyId] = useState(null)
  const [message, setMessage] = useState('')

  function redirectToLogin() {
    const returnTo = `${window.location.pathname}${window.location.search}`
    window.location.assign(`/login?authRequired=1&returnTo=${encodeURIComponent(returnTo)}`)
  }

  const loadApplications = useCallback(async () => {
    setLoading(true)
    setError('')
    setActionError('')
    try {
      setApplications(await getMyApplications())
    } catch (err) {
      if (isAuthRequiredError(err)) redirectToLogin()
      else setError(t.loadError)
    } finally {
      setLoading(false)
    }
  }, [t.loadError])

  useEffect(() => {
    let active = true
    getMyApplications().then((rows) => {
      if (active) setApplications(rows)
    }).catch((err) => {
      if (!active) return
      if (isAuthRequiredError(err)) redirectToLogin()
      else setError(t.loadError)
    }).finally(() => {
      if (active) setLoading(false)
    })
    return () => { active = false }
  }, [t.loadError, user?.id])

  async function handleWithdraw(applicationId) {
    setBusyId(applicationId)
    setActionError('')
    setMessage('')
    try {
      const updated = await withdrawApplication(applicationId)
      setApplications((current) => current.map((application) => application.id === updated.id ? updated : application))
      setMessage(t.withdrawn)
    } catch (err) {
      if (isAuthRequiredError(err)) redirectToLogin()
      else setActionError(t.withdrawError)
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="site-shell" dir={isArabic ? 'rtl' : 'ltr'}>
      <Navbar />
      <main className="listing-page applications-page">
        <header className="listing-heading">
          <span className="section-kicker">NEXORA / CAREERS</span>
          <h1>{t.title}</h1>
          <p>{t.intro}</p>
        </header>
        {loading && <p className="listing-empty" role="status">{t.loading}</p>}
        {!loading && error && <div className="listing-error" role="alert"><p>{error}</p><button className="secondary-button" onClick={loadApplications}>{t.retry}</button></div>}
        {!loading && !error && applications.length === 0 && <p className="listing-empty">{t.empty}</p>}
        {!loading && !error && applications.length > 0 && (
          <div className="application-list">
            {applications.map((application) => (
              <article className="application-card" key={application.id}>
                <div className="application-card-main">
                  <span className="section-kicker">{t.job} #{application.job_id}</span>
                  <h2><a href={`/jobs/${encodeURIComponent(application.job_id)}`}>{application.jobs?.title || `${t.job} #${application.job_id}`}</a></h2>
                  {application.jobs?.companies?.name && <p>{application.jobs.companies.name}</p>}
                  <dl className="application-meta">
                    <div><dt>{t.applied}</dt><dd>{application.applied_at ? new Intl.DateTimeFormat(language === 'ar' ? 'ar' : 'en', { dateStyle: 'medium' }).format(new Date(application.applied_at)) : '—'}</dd></div>
                    <div><dt>{t.status}</dt><dd><span className={`application-status status-${application.status}`}>{t.statuses[application.status] || application.status}</span></dd></div>
                  </dl>
                </div>
                {application.status !== 'withdrawn' && (
                  <button className="secondary-button withdraw-button" type="button" disabled={busyId === application.id} onClick={() => handleWithdraw(application.id)}>
                    {busyId === application.id ? t.withdrawing : t.withdraw}
                  </button>
                )}
              </article>
            ))}
          </div>
        )}
        {message && <p className="form-success" role="status">{message}</p>}
        {actionError && <p className="form-error" role="alert">{actionError}</p>}
      </main>
    </div>
  )
}

export default Applications
