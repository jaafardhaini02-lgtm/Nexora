import { useEffect, useMemo, useState } from 'react'
import Navbar from '../components/Navbar'
import CompanyLogo from '../components/CompanyLogo'
import EditorialImage from '../components/EditorialImage'
import { useLanguage } from '../context/language-context'
import { listPublicCompanies } from '../services/companies'
import companiesEditorialImage from '../assets/companies-editorial.jpg'

const copy = {
  en: { title: 'Approved companies', intro: 'Explore organizations with an approved public profile.', search: 'Search companies', searchPlaceholder: 'Company name, location, or description', noMatches: 'No companies match your search.', clearSearch: 'Clear search', loading: 'Loading companies…', empty: 'No approved companies are available yet.', error: 'Companies could not be loaded.', retry: 'Try again', view: 'View company', location: 'Location not specified', imageAlt: 'A modern shared office workspace' },
  ar: { title: 'الشركات المعتمدة', intro: 'استكشف الشركات التي لديها ملف عام معتمد.', search: 'ابحث عن الشركات', searchPlaceholder: 'اسم الشركة أو موقعها أو وصفها', noMatches: 'لا توجد شركات تطابق بحثك.', clearSearch: 'مسح البحث', loading: 'جارٍ تحميل الشركات…', empty: 'لا توجد شركات معتمدة متاحة حاليًا.', error: 'تعذر تحميل الشركات.', retry: 'أعد المحاولة', view: 'عرض الشركة', location: 'الموقع غير محدد', imageAlt: 'مساحة عمل مكتبية حديثة ومشتركة' },
}

function companyLocation(company) { return [company.city, company.country].filter(Boolean).join(', ') }

function Companies() {
  const { language, isArabic } = useLanguage()
  const t = copy[language]
  const [companies, setCompanies] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function retry() {
    setLoading(true); setError('')
    try { setCompanies(await listPublicCompanies()) } catch (err) { setError(err.message || t.error) } finally { setLoading(false) }
  }

  useEffect(() => {
    let active = true
    listPublicCompanies().then((data) => { if (active) setCompanies(data) })
      .catch((err) => { if (active) setError(err.message || 'Could not load companies.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const visibleCompanies = useMemo(() => {
    const query = search.trim().toLocaleLowerCase()
    if (!query) return companies
    return companies.filter((company) => [company.name, company.description, company.city, company.country]
      .some((value) => String(value ?? '').toLocaleLowerCase().includes(query)))
  }, [companies, search])

  return (
    <div className="site-shell" dir={isArabic ? 'rtl' : 'ltr'}><Navbar />
      <main className="listing-page">
        <header className="listing-heading listing-heading-media"><div><span className="section-kicker">NEXORA / COMPANIES</span><h1>{t.title}</h1><p>{t.intro}</p></div><EditorialImage className="listing-heading-image" src={companiesEditorialImage} alt={t.imageAlt} loading="eager" /></header>
        <div className="company-search course-search"><label><span>{t.search}</span><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t.searchPlaceholder} aria-label={t.search} /></label></div>
        {loading ? <p className="listing-empty" role="status">{t.loading}</p> : error ? <div className="listing-error" role="alert"><p>{error}</p><button className="secondary-button" onClick={retry}>{t.retry}</button></div> : companies.length === 0 ? <p className="listing-empty" role="status">{t.empty}</p> : visibleCompanies.length === 0 ? <div className="listing-empty" role="status"><p>{t.noMatches}</p><button className="secondary-button" type="button" onClick={() => setSearch('')}>{t.clearSearch}</button></div> : (
          <div className="job-grid company-grid">{visibleCompanies.map((company) => <article className="job-card company-card" key={company.id}>
            <div className="company-card-heading"><CompanyLogo name={company.name} logoUrl={company.logo_url} /><span className="section-kicker">{companyLocation(company) || t.location}</span></div>
            <h2>{company.name}</h2>
            {company.description && <p className="job-summary">{company.description}</p>}
            <a className="primary-button" href={`/companies/${encodeURIComponent(company.id)}`}>{t.view}</a>
          </article>)}</div>
        )}
      </main>
    </div>
  )
}

export default Companies
