import { useEffect, useMemo, useState } from 'react'
import Navbar from '../components/Navbar'
import CompanyLogo from '../components/CompanyLogo'
import SaveJobButton from '../components/SaveJobButton'
import { useAuth } from '../context/auth-context'
import { useLanguage } from '../context/language-context'
import { listPublicJobs } from '../services/jobs'
import { isAuthRequiredError, listMySavedJobIds, saveJob, unsaveJob } from '../services/savedJobs'
import { filterPublicJobs, jobLocationOf } from '../utils/jobFilters'
import { paginateItems } from '../utils/pagination'
import EditorialImage from '../components/EditorialImage'
import jobsEditorialImage from '../assets/job-search-editorial.jpg'

const copy = {
  en: {
    title: 'Find work that moves you forward', intro: 'Explore current opportunities from approved companies.', filters: 'Refine results',
    keyword: 'Job title or keyword', location: 'City or country', search: 'Search roles',
    employment: 'Employment type', workplace: 'Workplace', all: 'All options',
    loading: 'Loading current roles…', empty: 'No published jobs match these filters.',
    errorTitle: 'Jobs could not be loaded', retry: 'Try again', details: 'Full job details',
    unknownCompany: 'Company', noLocation: 'Location not specified', openRoles: 'Current openings',
    roleCount: 'roles', company: 'Company', jobLocation: 'Location', jobType: 'Employment', workplaceType: 'Workplace',
    viewDetails: 'View job details', imageAlt: 'A notebook and portfolio prepared for a job search', savedLoadError: 'Saved jobs could not be loaded.', saveError: 'Could not update saved jobs.',
  },
  ar: {
    title: 'اعثر على عمل يفتح لك آفاقًا جديدة', intro: 'استكشف الفرص المتاحة لدى الشركات المعتمدة.', filters: 'تصفية النتائج',
    keyword: 'المسمى الوظيفي أو كلمة مفتاحية', location: 'المدينة أو الدولة', search: 'ابحث عن وظائف',
    employment: 'نوع التوظيف', workplace: 'مكان العمل', all: 'كل الخيارات',
    loading: 'جارٍ تحميل الوظائف…', empty: 'لا توجد وظائف منشورة تطابق عوامل البحث.',
    errorTitle: 'تعذر تحميل الوظائف', retry: 'أعد المحاولة', details: 'تفاصيل الوظيفة',
    unknownCompany: 'شركة', noLocation: 'الموقع غير محدد', openRoles: 'الوظائف المتاحة',
    roleCount: 'وظائف', company: 'الشركة', jobLocation: 'الموقع', jobType: 'التوظيف', workplaceType: 'مكان العمل',
    viewDetails: 'عرض تفاصيل الوظيفة', imageAlt: 'دفتر وملف أعمال مجهّزان للبحث عن وظيفة',
  },
}

const JOBS_PER_PAGE = 10

function companyOf(job) {
  return Array.isArray(job.companies) ? job.companies[0] : job.companies
}

function valuesFrom(jobs, field) {
  return [...new Set(jobs.map((job) => job[field]).filter(Boolean))]
    .sort((first, second) => String(first).localeCompare(String(second)))
}

function Jobs() {
  const { language, isArabic } = useLanguage()
  const { user, loading: authLoading } = useAuth()
  const t = copy[language]
  const params = new URLSearchParams(window.location.search)
  const [jobs, setJobs] = useState([])
  const [keyword, setKeyword] = useState(params.get('keyword') ?? '')
  const [location, setLocation] = useState(params.get('location') ?? '')
  const [employmentType, setEmploymentType] = useState('')
  const [workplaceType, setWorkplaceType] = useState('')
  const [jobPage, setJobPage] = useState(1)
  const [selectedJobId, setSelectedJobId] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [savedJobIds, setSavedJobIds] = useState(() => new Set())
  const [savedOwnerId, setSavedOwnerId] = useState('')
  const [savingJobId, setSavingJobId] = useState(null)
  const [savedJobsError, setSavedJobsError] = useState('')

  useEffect(() => {
    if (authLoading || !user) return undefined
    let active = true
    listMySavedJobIds().then((ids) => {
      if (active) {
        setSavedJobIds(new Set(ids.map(String)))
        setSavedOwnerId(user.id)
      }
    }).catch((err) => {
      if (!active) return
      if (isAuthRequiredError(err)) {
        const returnTo = `${window.location.pathname}${window.location.search}`
        window.location.assign(`/login?authRequired=1&returnTo=${encodeURIComponent(returnTo)}`)
      } else setSavedJobsError(isArabic ? 'تعذر تحميل الوظائف المحفوظة.' : t.savedLoadError)
    })
    return () => { active = false }
  }, [authLoading, user, t.savedLoadError, isArabic])

  async function toggleSavedJob(jobId) {
    if (!user) return
    const alreadySaved = savedOwnerId === user.id && savedJobIds.has(String(jobId))
    setSavingJobId(jobId)
    setSavedJobsError('')
    try {
      if (alreadySaved) await unsaveJob(jobId)
      else await saveJob(jobId)
      setSavedJobIds((current) => {
        const next = new Set(current)
        if (alreadySaved) next.delete(String(jobId))
        else next.add(String(jobId))
        return next
      })
      setSavedOwnerId(user.id)
    } catch (err) {
      if (isAuthRequiredError(err)) {
        const returnTo = `${window.location.pathname}${window.location.search}`
        window.location.assign(`/login?authRequired=1&returnTo=${encodeURIComponent(returnTo)}`)
      } else setSavedJobsError(isArabic ? 'تعذر تحديث الوظائف المحفوظة.' : t.saveError)
    } finally {
      setSavingJobId(null)
    }
  }

  async function loadJobs() {
    setLoading(true)
    setError('')
    try {
      setJobs(await listPublicJobs())
    } catch (err) {
      setError(err.message || t.errorTitle)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    listPublicJobs().then((data) => {
      if (active) setJobs(data)
    }).catch((err) => {
      if (active) setError(err.message || 'Jobs could not be loaded')
    }).finally(() => {
      if (active) setLoading(false)
    })
    return () => { active = false }
  }, [])

  const employmentTypes = useMemo(() => valuesFrom(jobs, 'employment_type'), [jobs])
  const workplaceTypes = useMemo(() => valuesFrom(jobs, 'workplace_type'), [jobs])
  const visibleJobs = useMemo(() => filterPublicJobs(jobs, { keyword, location }).filter((job) =>
    (!employmentType || job.employment_type === employmentType)
    && (!workplaceType || job.workplace_type === workplaceType)),
  [jobs, keyword, location, employmentType, workplaceType])
  const pageCount = Math.max(1, Math.ceil(visibleJobs.length / JOBS_PER_PAGE))
  const currentJobPage = Math.min(jobPage, pageCount)
  const pageJobs = paginateItems(visibleJobs, currentJobPage, JOBS_PER_PAGE)
  const selectedJob = visibleJobs.find((job) => String(job.id) === String(selectedJobId)) || visibleJobs[0]
  const selectedCompany = selectedJob ? companyOf(selectedJob) : null

  function changeJobPage(nextPage) {
    setJobPage(nextPage)
    const firstJob = paginateItems(visibleJobs, nextPage, JOBS_PER_PAGE)[0]
    if (firstJob) setSelectedJobId(firstJob.id)
  }

  function handleSearch(event) {
    event.preventDefault()
    const searchParams = new URLSearchParams()
    if (keyword.trim()) searchParams.set('keyword', keyword.trim())
    if (location.trim()) searchParams.set('location', location.trim())
    const query = searchParams.toString()
    window.history.replaceState(null, '', `/jobs${query ? `?${query}` : ''}`)
  }

  return (
    <div className="site-shell" dir={isArabic ? 'rtl' : 'ltr'}>
      <Navbar />
      <main className="listing-page jobs-page-content">
        <header className="jobs-listing-header jobs-listing-header-media">
          <div className="jobs-listing-intro"><span className="section-kicker">NEXORA / CAREERS</span><h1>{t.title}</h1><p>{t.intro}</p></div>
          <EditorialImage className="jobs-listing-image" src={jobsEditorialImage} alt={t.imageAlt} loading="eager" />
          <form className="job-search-panel" onSubmit={handleSearch}>
            <label><span>{t.keyword}</span><input value={keyword} onChange={(event) => { setKeyword(event.target.value); setJobPage(1) }} /></label>
            <label><span>{t.location}</span><input value={location} onChange={(event) => { setLocation(event.target.value); setJobPage(1) }} /></label>
            <button className="primary-button" type="submit">{t.search}</button>
          </form>
        </header>

        {savedJobsError && <p className="form-error saved-jobs-inline-error" role="alert">{savedJobsError}</p>}

        <div className="jobs-workspace">
          <aside className="jobs-filter-sidebar" aria-label={t.filters}>
            <h2>{t.filters}</h2>
            <form className="job-refine-filters" onSubmit={(event) => event.preventDefault()}>
              <label><span>{t.employment}</span><select value={employmentType} onChange={(event) => { setEmploymentType(event.target.value); setJobPage(1) }}>
                <option value="">{t.all}</option>{employmentTypes.map((value) => <option key={value} value={value}>{String(value).replaceAll('_', ' ')}</option>)}
              </select></label>
              <label><span>{t.workplace}</span><select value={workplaceType} onChange={(event) => { setWorkplaceType(event.target.value); setJobPage(1) }}>
                <option value="">{t.all}</option>{workplaceTypes.map((value) => <option key={value} value={value}>{String(value).replaceAll('_', ' ')}</option>)}
              </select></label>
            </form>
          </aside>
          <section className="jobs-results" aria-labelledby="jobs-results-title">
            <div className="results-heading">
              <h2 id="jobs-results-title">{t.openRoles}</h2>
              {!loading && !error && <span className="results-count">{visibleJobs.length} {t.roleCount}</span>}
            </div>
            {loading ? <p className="listing-empty" role="status">{t.loading}</p> : error ? (
              <div className="listing-error" role="alert"><strong>{t.errorTitle}</strong><p>{error}</p><button className="secondary-button" type="button" onClick={loadJobs}>{t.retry}</button></div>
            ) : visibleJobs.length === 0 ? <p className="listing-empty" role="status">{t.empty}</p> : (
              <div className="job-result-list">
                {pageJobs.map((job) => {
                  const company = companyOf(job)
                  const isSelected = String(selectedJob?.id) === String(job.id)
                  return (
                    <article className={`job-result${isSelected ? ' is-selected' : ''}`} key={job.id}>
                      <button className="job-result-select" type="button" aria-pressed={isSelected} onClick={() => setSelectedJobId(job.id)}>
                        <CompanyLogo name={company?.name || t.unknownCompany} logoUrl={company?.logo_url} />
                        <span className="job-result-copy"><strong>{job.title}</strong><span>{company?.name || t.unknownCompany}</span></span>
                      </button>
                      <p className="job-location">{jobLocationOf(job) || t.noLocation}</p>
                      <div className="job-result-footer">
                        <div className="job-result-tags">
                          {job.employment_type && <span className="job-badge">{String(job.employment_type).replaceAll('_', ' ')}</span>}
                          {job.workplace_type && <span className="job-badge job-badge-muted">{String(job.workplace_type).replaceAll('_', ' ')}</span>}
                        </div>
                        <a className="text-link" href={`/jobs/${encodeURIComponent(job.id)}`}>{t.details}</a>
                        <SaveJobButton jobId={job.id} saved={savedOwnerId === user?.id && savedJobIds.has(String(job.id))} busy={String(savingJobId) === String(job.id)} checking={Boolean(user && savedOwnerId !== user.id && !savedJobsError)} onToggle={toggleSavedJob} language={language} />
                      </div>
                    </article>
                  )
                })}
              </div>
            )}
            {!loading && !error && visibleJobs.length > JOBS_PER_PAGE && <nav className="job-pagination" aria-label={isArabic ? 'صفحات نتائج الوظائف' : 'Job result pages'}>
              <button className="secondary-button" type="button" disabled={currentJobPage <= 1} onClick={() => changeJobPage(currentJobPage - 1)}>{isArabic ? 'السابق' : 'Previous'}</button>
              <span aria-live="polite">{isArabic ? `الصفحة ${currentJobPage} من ${pageCount}` : `Page ${currentJobPage} of ${pageCount}`}</span>
              <button className="secondary-button" type="button" disabled={currentJobPage >= pageCount} onClick={() => changeJobPage(currentJobPage + 1)}>{isArabic ? 'التالي' : 'Next'}</button>
            </nav>}
          </section>

          {selectedJob && (
            <aside className="job-preview" aria-label={t.details}>
              <div className="job-preview-heading">
                <CompanyLogo name={selectedCompany?.name || t.unknownCompany} logoUrl={selectedCompany?.logo_url} size="large" />
                <div><span className="section-kicker">{selectedCompany?.name || t.unknownCompany}</span><h2>{selectedJob.title}</h2></div>
              </div>
              <dl className="job-detail-meta">
                <div><dt>{t.jobLocation}</dt><dd>{jobLocationOf(selectedJob) || t.noLocation}</dd></div>
                {selectedJob.employment_type && <div><dt>{t.jobType}</dt><dd>{String(selectedJob.employment_type).replaceAll('_', ' ')}</dd></div>}
                {selectedJob.workplace_type && <div><dt>{t.workplaceType}</dt><dd>{String(selectedJob.workplace_type).replaceAll('_', ' ')}</dd></div>}
              </dl>
              {selectedJob.description && <p className="job-preview-description">{selectedJob.description}</p>}
              <SaveJobButton jobId={selectedJob.id} saved={savedOwnerId === user?.id && savedJobIds.has(String(selectedJob.id))} busy={String(savingJobId) === String(selectedJob.id)} checking={Boolean(user && savedOwnerId !== user.id && !savedJobsError)} onToggle={toggleSavedJob} language={language} />
              <a className="primary-button" href={`/jobs/${encodeURIComponent(selectedJob.id)}`}>{t.viewDetails}</a>
            </aside>
          )}
        </div>
      </main>
    </div>
  )
}

export default Jobs
