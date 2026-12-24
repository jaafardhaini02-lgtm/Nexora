import { useEffect, useState } from 'react'
import ManagementWorkspace from '../components/ManagementWorkspace'
import CompanyLogo from '../components/CompanyLogo'
import { useLanguage } from '../context/language-context'
import {
  APPLICATION_STATUSES,
  getAdminOverview,
  listAdminApplications,
  listAdminDraftJobs,
  listAdminPendingCompanies,
  publishAdminJob,
  reviewAdminCompany,
  updateAdminApplicationStatus,
} from '../services/admin'

function AdminDashboard() {
  const { language } = useLanguage()
  const [overview, setOverview] = useState(null)
  const [applications, setApplications] = useState([])
  const [pendingCompanies, setPendingCompanies] = useState([])
  const [draftJobs, setDraftJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const [gateError, setGateError] = useState('')
  const [applicationError, setApplicationError] = useState('')
  const [companyReviewError, setCompanyReviewError] = useState('')
  const [jobReviewError, setJobReviewError] = useState('')
  const [busyId, setBusyId] = useState(null)
  const [reviewBusyId, setReviewBusyId] = useState(null)
  const [notice, setNotice] = useState('')
  const [reviewNotice, setReviewNotice] = useState('')
  const [selections, setSelections] = useState({})
  const ar = language === 'ar'
  const text = ar ? {
    title: 'لوحة الإدارة', intro: 'نظرة عامة من البيانات المتاحة، ومراجعة طلبات التوظيف.', loading: 'جارٍ التحقق من صلاحية الإدارة وتحميل البيانات…',
    denied: 'هذا الحساب لا يملك صلاحية إدارية مؤكدة.', unavailable: 'تعذر التحقق من صلاحية الإدارة. لم تُحمّل بيانات إدارية.',
    companies: 'الشركات المعتمدة', jobs: 'الوظائف المنشورة', courses: 'الدورات المنشورة', applications: 'طلبات التوظيف',
    unavailableCount: 'غير متاح وفق الصلاحيات الحالية', applicationTitle: 'مراجعة طلبات التوظيف', recent: 'أحدث 50 طلبًا',
    noApplications: 'لا توجد طلبات متاحة للعرض.', loadAppsError: 'تعذرت قراءة الطلبات وفق الصلاحيات الحالية.', retry: 'إعادة المحاولة',
    id: 'معرّف الطلب', job: 'معرّف الوظيفة', applicant: 'معرّف المتقدّم', status: 'الحالة', applied: 'تاريخ التقديم',
    choose: 'اختر الحالة', update: 'تحديث الحالة', updating: 'جارٍ التحديث…', updated: 'تم تحديث الحالة.',
    statuses: { submitted: 'مُرسل', reviewed: 'تمت المراجعة', shortlisted: 'ضمن القائمة المختصرة', accepted: 'مقبول', rejected: 'مرفوض', withdrawn: 'مسحوب' },
    companyReviewTitle: 'طلبات الشركات قيد المراجعة', jobReviewTitle: 'مسودات شركات معتمدة',
    noCompanyRequests: 'لا توجد طلبات شركات معلّقة.', noDraftJobs: 'لا توجد مسودات لشركات معتمدة.',
    loadCompanyError: 'تعذرت قراءة طلبات الشركات بالصلاحيات الحالية.', loadJobError: 'تعذرت قراءة مسودات الوظائف بالصلاحيات الحالية.',
    companyActionError: 'تعذر تحديث طلب الشركة. قد لا تسمح الصلاحيات الحالية بذلك.', jobActionError: 'تعذر نشر الوظيفة. قد لا تسمح الصلاحيات الحالية بذلك.',
    approve: 'اعتماد', reject: 'رفض', pending: 'قيد المراجعة', draft: 'مسودة', publish: 'نشر الوظيفة', keepDraft: 'تبقى الوظيفة مسودة إلى أن تُنشر؛ لا توجد حالة رفض منفصلة.',
    companyReviewed: 'تم تحديث حالة الشركة.', jobPublished: 'تم نشر الوظيفة.',
    reviewLimits: 'مراجعة الدورات غير مفعّلة: لم يتم التحقق من صلاحيات الإدارة الخاصة بها.',
  } : {
    title: 'Admin dashboard', intro: 'Overview of data visible through current permissions, plus job application review.', loading: 'Verifying administrator access and loading data…',
    denied: 'This account does not have verified administrator access.', unavailable: 'Administrator access could not be verified. No admin data was loaded.',
    companies: 'Approved companies', jobs: 'Published jobs', courses: 'Published courses', applications: 'Job applications',
    unavailableCount: 'Unavailable under current permissions', applicationTitle: 'Job application review', recent: 'Most recent 50 applications',
    noApplications: 'No applications are available to review.', loadAppsError: 'Applications could not be read with the current permissions.', retry: 'Retry',
    id: 'Application ID', job: 'Job ID', applicant: 'Applicant ID', status: 'Status', applied: 'Applied',
    choose: 'Choose status', update: 'Update status', updating: 'Updating…', updated: 'Status updated.',
    statuses: { submitted: 'Submitted', reviewed: 'Reviewed', shortlisted: 'Shortlisted', accepted: 'Accepted', rejected: 'Rejected', withdrawn: 'Withdrawn' },
    companyReviewTitle: 'Pending company requests', jobReviewTitle: 'Draft jobs from approved companies',
    noCompanyRequests: 'There are no pending company requests.', noDraftJobs: 'There are no drafts from approved companies.',
    loadCompanyError: 'Company requests could not be read with the current permissions.', loadJobError: 'Draft jobs could not be read with the current permissions.',
    companyActionError: 'The company request could not be updated. Current permissions may not allow this action.', jobActionError: 'The job could not be published. Current permissions may not allow this action.',
    approve: 'Approve', reject: 'Reject', pending: 'Pending review', draft: 'Draft', publish: 'Publish job', keepDraft: 'The job remains a draft until published; there is no separate rejection status.',
    companyReviewed: 'Company status updated.', jobPublished: 'Job published.',
    reviewLimits: 'Course review is disabled because its administrator permissions have not been verified.',
  }

  useEffect(() => {
    let active = true
    getAdminOverview().then((data) => {
      if (!active) return
      setOverview(data)
      return Promise.all([
        listAdminApplications().then((rows) => {
          if (active) { setApplications(rows); setApplicationError('') }
        }).catch(() => { if (active) setApplicationError(text.loadAppsError) }),
        listAdminPendingCompanies().then((rows) => {
          if (active) { setPendingCompanies(rows); setCompanyReviewError('') }
        }).catch(() => { if (active) setCompanyReviewError(text.loadCompanyError) }),
        listAdminDraftJobs().then((rows) => {
          if (active) { setDraftJobs(rows); setJobReviewError('') }
        }).catch(() => { if (active) setJobReviewError(text.loadJobError) }),
      ])
    }).catch((error) => {
      if (!active) return
      setGateError(error.code === 'ADMIN_FORBIDDEN' ? text.denied : text.unavailable)
      if (error.code === 'AUTH_REQUIRED') {
        window.location.replace(`/login?authRequired=1&returnTo=${encodeURIComponent('/admin-dashboard')}`)
      }
    }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [text.denied, text.loadAppsError, text.loadCompanyError, text.loadJobError, text.unavailable])

  async function reloadApplications() {
    setApplicationError('')
    try { setApplications(await listAdminApplications()) }
    catch { setApplicationError(text.loadAppsError) }
  }

  async function changeStatus(applicationId) {
    const status = selections[applicationId]
    if (!status) return
    setBusyId(applicationId)
    setApplicationError('')
    setNotice('')
    try {
      const updated = await updateAdminApplicationStatus(applicationId, status)
      setApplications((rows) => rows.map((row) => row.id === updated.id ? { ...row, status: updated.status } : row))
      setNotice(text.updated)
    } catch (error) {
      setApplicationError(error.message || text.loadAppsError)
    } finally { setBusyId(null) }
  }

  async function reviewCompany(companyId, status) {
    setReviewBusyId(`company:${companyId}`)
    setCompanyReviewError('')
    setReviewNotice('')
    try {
      await reviewAdminCompany(companyId, status)
      setPendingCompanies((rows) => rows.filter((row) => row.id !== companyId))
      setReviewNotice(text.companyReviewed)
    } catch (error) {
      setCompanyReviewError(error.message || text.companyActionError)
    } finally { setReviewBusyId(null) }
  }

  async function publishJob(jobId) {
    setReviewBusyId(`job:${jobId}`)
    setJobReviewError('')
    setReviewNotice('')
    try {
      await publishAdminJob(jobId)
      setDraftJobs((rows) => rows.filter((row) => row.id !== jobId))
      setReviewNotice(text.jobPublished)
    } catch (error) {
      setJobReviewError(error.message || text.jobActionError)
    } finally { setReviewBusyId(null) }
  }

  async function reloadCompanyRequests() {
    setCompanyReviewError('')
    try { setPendingCompanies(await listAdminPendingCompanies()) }
    catch { setCompanyReviewError(text.loadCompanyError) }
  }

  async function reloadDraftJobs() {
    setJobReviewError('')
    try { setDraftJobs(await listAdminDraftJobs()) }
    catch { setJobReviewError(text.loadJobError) }
  }

  const formatDate = (value) => value ? new Intl.DateTimeFormat(ar ? 'ar' : 'en', { dateStyle: 'medium' }).format(new Date(value)) : '—'

  return <ManagementWorkspace variant="admin">
    <main className="account-page admin-dashboard" id="admin-overview">
      <header className="management-page-heading">
      <span className="section-kicker">NEXORA / ADMIN</span>
      <h1>{text.title}</h1><p>{text.intro}</p>
      </header>
      {loading && <p role="status">{text.loading}</p>}
      {!loading && gateError && <p className="error-message" role="alert">{gateError}</p>}
      {!loading && overview && <>
        <section className="admin-stat-grid" aria-label={text.title}>
          {[
            ['approvedCompanies', text.companies], ['publishedJobs', text.jobs],
            ['publishedCourses', text.courses], ['applications', text.applications],
          ].map(([key, label]) => <article className="admin-stat-card" key={key}>
            <span>{label}</span><strong>{overview[key].value ?? text.unavailableCount}</strong>
            {overview[key].error && <small>{overview[key].error}</small>}
          </article>)}
        </section>
        {reviewNotice && <p className="success-message" role="status">{reviewNotice}</p>}

        <section className="admin-review-section" id="admin-applications">
          <h2>{text.applicationTitle}</h2><p>{text.recent}</p>
          {applicationError && <p className="error-message" role="alert">{applicationError}</p>}
          {notice && <p className="success-message" role="status">{notice}</p>}
          {!applicationError && applications.length === 0 ? <p className="empty-state">{text.noApplications}</p> :
            applications.length > 0 && <div className="admin-application-list">{applications.map((application) => <article className="admin-application-card" key={application.id}>
              <dl>
                <div><dt>{text.id}</dt><dd>{application.id}</dd></div>
                <div><dt>{text.job}</dt><dd>{application.job_id}</dd></div>
                <div><dt>{text.applicant}</dt><dd>{application.applicant_id}</dd></div>
                <div><dt>{text.applied}</dt><dd>{formatDate(application.applied_at)}</dd></div>
                <div><dt>{text.status}</dt><dd><span className={`status-badge status-${application.status}`}>{text.statuses[application.status] || application.status}</span></dd></div>
              </dl>
              <div className="admin-application-actions">
                <select aria-label={`${text.choose}: ${application.id}`} value={selections[application.id] ?? ''} onChange={(event) => setSelections((current) => ({ ...current, [application.id]: event.target.value }))}>
                  <option value="">{text.choose}</option>
                  {APPLICATION_STATUSES.map((status) => <option key={status} value={status}>{text.statuses[status]}</option>)}
                </select>
                <button className="primary-button" type="button" disabled={!selections[application.id] || busyId === application.id} onClick={() => changeStatus(application.id)}>
                  {busyId === application.id ? text.updating : text.update}
                </button>
              </div>
            </article>)}</div>}
          {applicationError && <button className="login-button" type="button" onClick={reloadApplications}>{text.retry}</button>}
        </section>
        <section className="admin-review-section" id="admin-company-review">
          <h2>{text.companyReviewTitle}</h2>
          {companyReviewError && <p className="error-message" role="alert">{companyReviewError}</p>}
          {companyReviewError ? <button className="login-button" type="button" onClick={reloadCompanyRequests}>{text.retry}</button> : pendingCompanies.length === 0 ? <p className="empty-state">{text.noCompanyRequests}</p> :
            <div className="admin-application-list">{pendingCompanies.map((company) => {
              const location = [company.city, company.country].filter(Boolean).join(', ')
              return <article className="admin-application-card admin-company-review-card" key={company.id}>
              <div className="admin-review-identity"><CompanyLogo name={company.name} logoUrl={company.logo_url} /><div><h3>{company.name}</h3><p>{company.slug}</p><span className="status-badge status-pending">{text.pending}</span></div></div>
              <div className="admin-review-summary">{location && <p>{location}</p>}{company.description && <p>{company.description}</p>}</div>
              <div className="admin-application-actions">
                <button className="primary-button" type="button" disabled={reviewBusyId === `company:${company.id}`} onClick={() => reviewCompany(company.id, 'approved')}>{text.approve}</button>
                <button className="secondary-button" type="button" disabled={reviewBusyId === `company:${company.id}`} onClick={() => reviewCompany(company.id, 'rejected')}>{text.reject}</button>
              </div>
            </article>})}</div>}
        </section>
        <section className="admin-review-section" id="admin-job-review">
          <h2>{text.jobReviewTitle}</h2>
          {jobReviewError && <p className="error-message" role="alert">{jobReviewError}</p>}
          {jobReviewError ? <button className="login-button" type="button" onClick={reloadDraftJobs}>{text.retry}</button> : draftJobs.length === 0 ? <p className="empty-state">{text.noDraftJobs}</p> :
            <div className="admin-application-list">{draftJobs.map((job) => {
              const company = Array.isArray(job.companies) ? job.companies[0] : job.companies
              return <article className="admin-application-card admin-job-review-card" key={job.id}>
                <div><h3>{job.title}</h3><p>{company?.name}</p>{job.description && <p className="admin-review-description">{job.description}</p>}<span className="status-badge status-draft">{text.draft}</span></div>
                <div className="admin-application-actions">
                  <button className="primary-button" type="button" disabled={reviewBusyId === `job:${job.id}`} onClick={() => publishJob(job.id)}>{text.publish}</button>
                  <small>{text.keepDraft}</small>
                </div>
              </article>
            })}</div>}
        </section>
        <p className="admin-review-limits">{text.reviewLimits}</p>
      </>}
    </main>
  </ManagementWorkspace>
}

export default AdminDashboard
