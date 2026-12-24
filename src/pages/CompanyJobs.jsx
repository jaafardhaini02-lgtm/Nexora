import { useCallback, useEffect, useState } from 'react'
import { createDraftJob, listCompanyJobs, updateDraftJob } from '../services/jobs'
import { getCompanyApplications, updateCompanyApplicationStatus } from '../services/applications'

const blankJob = { title: '', description: '' }

function CompanyJobs({ company, isArabic }) {
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [applications, setApplications] = useState([])
  const [applicationsLoaded, setApplicationsLoaded] = useState(false)
  const [applicationsError, setApplicationsError] = useState('')
  const [applicationBusyId, setApplicationBusyId] = useState('')
  const [applicationSelections, setApplicationSelections] = useState({})
  const [applicationNotice, setApplicationNotice] = useState('')
  const [form, setForm] = useState(blankJob)
  const [editingId, setEditingId] = useState(null)
  const text = isArabic ? {
    title: 'وظائف الشركة', jobsCount: 'وظيفة', create: 'إنشاء مسودة وظيفة', edit: 'تعديل المسودة', jobTitle: 'المسمى الوظيفي',
    description: 'الوصف', save: 'حفظ المسودة', update: 'حفظ التعديل', cancel: 'إلغاء', loading: 'جارٍ تحميل الوظائف…',
    empty: 'لا توجد وظائف لهذه الشركة بعد.', retry: 'إعادة المحاولة', draft: 'مسودة', published: 'منشورة',
    closed: 'مغلقة', other: 'حالة الوظيفة', blankDescription: 'إذا تُرك الوصف فارغًا فلن يُرسل ضمن التعديل.',
  } : {
    title: 'Company jobs', jobsCount: 'jobs', create: 'Create a job draft', edit: 'Edit draft', jobTitle: 'Job title',
    description: 'Description', save: 'Save draft', update: 'Save changes', cancel: 'Cancel', loading: 'Loading jobs…',
    empty: 'This company has no jobs yet.', retry: 'Retry', draft: 'Draft', published: 'Published',
    closed: 'Closed', other: 'Job status', blankDescription: 'A blank description is omitted from the write.',
  }
  const labelStatus = (status) => ({ draft: text.draft, published: text.published, closed: text.closed }[status] || `${text.other}: ${status}`)
  const reviewLabels = isArabic ? {
    title: 'طلبات التوظيف', none: 'لا توجد طلبات لهذه الوظيفة بعد.', error: 'تعذر تحميل الطلبات أو تحديثها وفق الصلاحيات الحالية.',
    applicant: 'طلب توظيف', applied: 'تاريخ التقديم', cover: 'رسالة التقديم', status: 'الحالة', update: 'تحديث الحالة',
    updated: 'تم تحديث حالة الطلب.', retry: 'إعادة المحاولة', reviewed: 'تمت المراجعة', shortlisted: 'ضمن القائمة المختصرة', accepted: 'مقبول', rejected: 'مرفوض', withdrawn: 'مسحوب',
  } : {
    title: 'Applications', none: 'No applications for this job yet.', error: 'Applications could not be loaded or updated under the current permissions.', loading: 'Loading applications…',
    applicant: 'Application', applied: 'Applied', cover: 'Cover letter', status: 'Status', update: 'Update status',
    updated: 'Application status updated.', retry: 'Retry', reviewed: 'Reviewed', shortlisted: 'Shortlisted', accepted: 'Accepted', rejected: 'Rejected', withdrawn: 'Withdrawn',
  }

  const loadJobs = useCallback(async () => {
    try {
      setJobs(await listCompanyJobs(company.id))
      setError('')
    }
    catch (err) {
      if (err.code === 'AUTH_REQUIRED') {
        window.location.replace(`/login?authRequired=1&returnTo=${encodeURIComponent('/company-dashboard')}`)
        return
      }
      setError(err.message)
    } finally { setLoading(false) }
  }, [company.id])

  const loadApplications = useCallback(async () => {
    try {
      setApplications(await getCompanyApplications(company.id))
      setApplicationsError('')
    } catch (err) {
      if (err.code === 'AUTH_REQUIRED') {
        window.location.replace(`/login?authRequired=1&returnTo=${encodeURIComponent('/company-dashboard')}`)
        return
      }
      setApplicationsError(err.message || 'Could not load company applications.')
    } finally { setApplicationsLoaded(true) }
  }, [company.id])

  useEffect(() => {
    let active = true
    listCompanyJobs(company.id).then((items) => { if (active) { setJobs(items); setError('') } }).catch((err) => {
      if (!active) return
      if (err.code === 'AUTH_REQUIRED') {
        window.location.replace(`/login?authRequired=1&returnTo=${encodeURIComponent('/company-dashboard')}`)
        return
      }
      setError(err.message)
    }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [company.id])

  useEffect(() => {
    let active = true
    Promise.resolve().then(() => { if (active) loadApplications() })
    return () => { active = false }
  }, [loadApplications])

  function beginEdit(job) {
    if (job.status !== 'draft') return
    setEditingId(job.id)
    setForm({ title: job.title ?? '', description: job.description ?? '' })
    setError('')
  }

  async function submit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      if (editingId) await updateDraftJob(company.id, editingId, form)
      else await createDraftJob(company.id, form)
      setEditingId(null)
      setForm(blankJob)
      await loadJobs()
    } catch (err) {
      if (err.code === 'AUTH_REQUIRED') {
        window.location.replace(`/login?authRequired=1&returnTo=${encodeURIComponent('/company-dashboard')}`)
        return
      }
      setError(err.message)
    } finally { setSaving(false) }
  }

  async function reviewApplication(applicationId) {
    const status = applicationSelections[applicationId]
    if (!status) return
    setApplicationBusyId(applicationId)
    setApplicationsError('')
    setApplicationNotice('')
    try {
      const updated = await updateCompanyApplicationStatus({ companyId: company.id, applicationId, status })
      setApplications((rows) => rows.map((row) => row.id === updated.id ? { ...row, status: updated.status } : row))
      setApplicationNotice(reviewLabels.updated)
    } catch (err) {
      if (err.code === 'AUTH_REQUIRED') {
        window.location.replace(`/login?authRequired=1&returnTo=${encodeURIComponent('/company-dashboard')}`)
        return
      }
      setApplicationsError(err.message || reviewLabels.error)
    } finally { setApplicationBusyId('') }
  }

  const formatAppliedDate = (value) => value ? new Intl.DateTimeFormat(isArabic ? 'ar' : 'en', { dateStyle: 'medium' }).format(new Date(value)) : '—'

  return <section className="company-jobs-panel">
    <div className="company-jobs-heading"><h4>{text.title}</h4>{!loading && jobs.length > 0 && <span className="management-count">{jobs.length} {text.jobsCount}</span>}</div>
    {error && <p className="error-message" role="alert">{error}</p>}
    <form className="account-form company-job-form" onSubmit={submit}>
      <label>{text.jobTitle}<input required value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></label>
      <label>{text.description}<textarea rows={3} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
      <small>{text.blankDescription}</small>
      <div className="company-form-actions">
        <button className="primary-button" type="submit" disabled={saving}>{saving ? '…' : editingId ? text.update : text.save}</button>
        {editingId && <button className="login-button" type="button" onClick={() => { setEditingId(null); setForm(blankJob) }}>{text.cancel}</button>}
      </div>
    </form>
    {loading ? <p role="status">{text.loading}</p> : error && jobs.length === 0 ?
      <button className="login-button" type="button" onClick={loadJobs}>{text.retry}</button> : jobs.length === 0 ?
        <p>{text.empty}</p> : <ul className="company-job-list">{jobs.map((job) => <li key={job.id}>
          <span><strong>{job.title}</strong><small className={`status-badge status-${job.status}`}>{labelStatus(job.status)}</small></span>
          {job.status === 'draft' && <button className="login-button" type="button" onClick={() => beginEdit(job)}>{text.edit}</button>}
          <section className="company-application-review">
            <h5>{reviewLabels.title}</h5>
            {applicationNotice && <p className="success-message" role="status">{applicationNotice}</p>}
            {applicationsError && <div className="error-message" role="alert"><p>{reviewLabels.error}</p><button className="login-button" type="button" onClick={() => { setApplicationsLoaded(false); loadApplications() }}>{reviewLabels.retry}</button></div>}
            {!applicationsLoaded && <p role="status">{isArabic ? 'جارٍ تحميل الطلبات…' : 'Loading applications…'}</p>}
            {applicationsLoaded && !applicationsError && applications.filter((application) => String(application.job_id) === String(job.id)).length === 0 && <p>{reviewLabels.none}</p>}
            {!applicationsError && applications.filter((application) => String(application.job_id) === String(job.id)).map((application) => (
              <article className="company-application-card" key={application.id}>
                <div><strong>{reviewLabels.applicant}</strong><p>{reviewLabels.applied}: {formatAppliedDate(application.applied_at)}</p></div>
                {application.cover_letter && <blockquote><strong>{reviewLabels.cover}</strong><br />{application.cover_letter}</blockquote>}
                <span className={`status-badge status-${application.status}`}>{reviewLabels.status}: {reviewLabels[application.status] || application.status}</span>
                {application.status !== 'withdrawn' && <div className="company-form-actions">
                  <select aria-label={`${reviewLabels.status} ${application.id}`} value={applicationSelections[application.id] ?? ''} onChange={(event) => setApplicationSelections((current) => ({ ...current, [application.id]: event.target.value }))}>
                    <option value="">{reviewLabels.status}</option>
                    {['reviewed', 'shortlisted', 'accepted', 'rejected'].map((status) => <option key={status} value={status}>{reviewLabels[status]}</option>)}
                  </select>
                  <button className="secondary-button" type="button" disabled={!applicationSelections[application.id] || applicationBusyId === application.id} onClick={() => reviewApplication(application.id)}>{applicationBusyId === application.id ? '…' : reviewLabels.update}</button>
                </div>}
              </article>
            ))}
          </section>
        </li>)}</ul>}
  </section>
}

export default CompanyJobs
