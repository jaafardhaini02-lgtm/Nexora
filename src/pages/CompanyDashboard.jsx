import { useCallback, useEffect, useState } from 'react'
import ManagementWorkspace from '../components/ManagementWorkspace'
import CompanyLogo from '../components/CompanyLogo'
import { useLanguage } from '../context/language-context'
import { createCompanyRequest, listMyCompanies, updateMyCompany } from '../services/companies'
import CompanyJobs from './CompanyJobs'

const emptyCompany = { name: '', slug: '', description: '', website: '', logo_url: '', country: '', city: '' }

function CompanyDashboard() {
  const { isArabic } = useLanguage()
  const [companies, setCompanies] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [form, setForm] = useState(emptyCompany)
  const [editingId, setEditingId] = useState(null)
  const [saving, setSaving] = useState(false)
  const text = isArabic ? {
    title: 'إدارة الشركات والوظائف', intro: 'قدّم طلب شركتك وأدر بياناتها ومسودات وظائفها.',
    request: 'طلب تسجيل شركة', edit: 'تعديل بيانات الشركة', name: 'اسم الشركة', slug: 'المعرّف المختصر',
    description: 'نبذة', website: 'الموقع الإلكتروني', logo: 'رابط الشعار', country: 'الدولة', city: 'المدينة',
    submit: 'إرسال الطلب', save: 'حفظ التغييرات', cancel: 'إلغاء', loading: 'جارٍ تحميل الشركات…',
    empty: 'لا توجد شركات مرتبطة بحسابك بعد.', retry: 'إعادة المحاولة', submitted: 'تم إرسال طلب الشركة.',
    updated: 'تم تحديث بيانات الشركة.', status: 'حالة التحقق', jobs: 'وظائف الشركة', companiesCount: 'شركة', editAction: 'تعديل البيانات',
    pending: 'قيد المراجعة', approved: 'معتمدة', rejected: 'مرفوضة', other: 'حالة أخرى', required: 'مطلوب', blankHint: 'الحقول الاختيارية الفارغة لا تُرسل.',
  } : {
    title: 'Company and job management', intro: 'Submit a company request, manage its details, and maintain job drafts.',
    request: 'Company registration request', edit: 'Edit company details', name: 'Company name', slug: 'Company slug',
    description: 'Description', website: 'Website', logo: 'Logo URL', country: 'Country', city: 'City',
    submit: 'Submit request', save: 'Save changes', cancel: 'Cancel', loading: 'Loading your companies…',
    empty: 'No companies are linked to your account yet.', retry: 'Retry', submitted: 'Company request submitted.',
    updated: 'Company details updated.', status: 'Verification status', jobs: 'Company jobs', companiesCount: 'companies', editAction: 'Edit details',
    pending: 'Pending review', approved: 'Approved', rejected: 'Rejected', other: 'Other status', required: 'Required', blankHint: 'Blank optional fields are omitted from the request.',
  }

  const loadCompanies = useCallback(async () => {
    try {
      setCompanies(await listMyCompanies())
      setError('')
    }
    catch (err) {
      if (err.code === 'AUTH_REQUIRED') {
        window.location.replace(`/login?authRequired=1&returnTo=${encodeURIComponent('/company-dashboard')}`)
        return
      }
      setError(err.message)
    } finally { setLoading(false) }
  }, [])

  useEffect(() => {
    let active = true
    listMyCompanies().then((items) => { if (active) { setCompanies(items); setError('') } }).catch((err) => {
      if (!active) return
      if (err.code === 'AUTH_REQUIRED') {
        window.location.replace(`/login?authRequired=1&returnTo=${encodeURIComponent('/company-dashboard')}`)
        return
      }
      setError(err.message)
    }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  function changeField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  function beginEdit(company) {
    setEditingId(company.id)
    setForm(Object.fromEntries(Object.keys(emptyCompany).map((key) => [key, company[key] ?? ''])))
    setNotice('')
    setError('')
  }

  async function submit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setNotice('')
    try {
      if (editingId) {
        await updateMyCompany(editingId, form)
        setNotice(text.updated)
      } else {
        await createCompanyRequest(form)
        setNotice(text.submitted)
      }
      setEditingId(null)
      setForm(emptyCompany)
      await loadCompanies()
    } catch (err) {
      if (err.code === 'AUTH_REQUIRED') {
        window.location.replace(`/login?authRequired=1&returnTo=${encodeURIComponent('/company-dashboard')}`)
        return
      }
      setError(err.message)
    } finally { setSaving(false) }
  }

  const statusLabel = (status) => ({ pending: text.pending, approved: text.approved, rejected: text.rejected }[status] || text.other)
  const field = (name, label, multiline = false) => (
    <label key={name}>{label}{multiline ? (
      <textarea name={name} value={form[name]} onChange={changeField} rows={4} />
    ) : (
      <input name={name} value={form[name]} onChange={changeField} required={name === 'name' || name === 'slug'} />
    )}</label>
  )

  return <ManagementWorkspace variant="company">
    <main className="account-page company-dashboard">
      <header className="management-page-heading">
      <span className="section-kicker">NEXORA · EMPLOYER</span>
      <h1>{text.title}</h1><p>{text.intro}</p>
      </header>
      {notice && <p className="success-message" role="status">{notice}</p>}
      {error && <p className="error-message" role="alert">{error}</p>}

      <section className="company-management-section" id="company-request">
        <h2>{editingId ? text.edit : text.request}</h2>
        <form className="account-form company-form" onSubmit={submit}>
          <div className="account-form-row">{field('name', text.name)}{field('slug', text.slug)}</div>
          {field('description', text.description, true)}
          <div className="account-form-row">{field('website', text.website)}{field('logo_url', text.logo)}</div>
          <div className="account-form-row">{field('country', text.country)}{field('city', text.city)}</div>
          <div className="company-form-actions">
            <button className="primary-button" type="submit" disabled={saving}>{saving ? '…' : editingId ? text.save : text.submit}</button>
            {editingId && <button className="login-button" type="button" onClick={() => { setEditingId(null); setForm(emptyCompany) }}>{text.cancel}</button>}
          </div>
          <small>{text.required}: {text.name}, {text.slug}. {text.blankHint}</small>
        </form>
      </section>

      <section className="company-list-section" id="company-list">
        <div className="management-section-heading"><div><h2>{isArabic ? 'شركاتي' : 'My companies'}</h2><p>{isArabic ? 'حسابات الشركات المرتبطة بجلستك الحالية.' : 'Company profiles linked to your current account.'}</p></div>{!loading && companies.length > 0 && <span className="management-count">{companies.length} {text.companiesCount}</span>}</div>
        {loading ? <p role="status">{text.loading}</p> : error && companies.length === 0 ?
          <button className="login-button" onClick={loadCompanies}>{text.retry}</button> : companies.length === 0 ?
            <p className="empty-state">{text.empty}</p> : companies.map((company) => <article className="company-management-card" key={company.id}>
            <div className="company-management-heading"><div className="company-management-identity"><CompanyLogo name={company.name} logoUrl={company.logo_url} /><div><h3>{company.name}</h3><p>{company.slug}</p></div></div>
                <span className={`status-badge status-${company.verification_status}`}>{statusLabel(company.verification_status)}</span></div>
              <p>{text.status}: {statusLabel(company.verification_status)}</p>
              <button className="login-button" type="button" onClick={() => beginEdit(company)}>{text.editAction}</button>
              <CompanyJobs company={company} isArabic={isArabic} />
            </article>)}
      </section>
    </main>
  </ManagementWorkspace>
}

export default CompanyDashboard
