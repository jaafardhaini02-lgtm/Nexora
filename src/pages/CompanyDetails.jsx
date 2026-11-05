import { useEffect, useState } from 'react'
import Navbar from '../components/Navbar'
import CompanyLogo from '../components/CompanyLogo'
import { useLanguage } from '../context/language-context'
import { getPublicCompany } from '../services/companies'

const copy = {
  en: { loading: 'Loading company…', unavailable: 'This company profile is unavailable.', error: 'Could not load this company.', back: 'All companies', website: 'Visit website', location: 'Location' },
  ar: { loading: 'جارٍ تحميل الشركة…', unavailable: 'ملف هذه الشركة غير متاح.', error: 'تعذر تحميل الشركة.', back: 'كل الشركات', website: 'زيارة الموقع', location: 'الموقع' },
}

function safeWebsite(value) {
  try {
    const url = new URL(value)
    return ['https:', 'http:'].includes(url.protocol) ? url.href : ''
  } catch { return '' }
}

function CompanyDetails({ id }) {
  const { language, isArabic } = useLanguage()
  const t = copy[language]
  const [company, setCompany] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function retry() {
    setLoading(true); setError('')
    try { setCompany(await getPublicCompany(id)) } catch (err) { setError(err.message || t.error) } finally { setLoading(false) }
  }

  useEffect(() => {
    let active = true
    getPublicCompany(id).then((data) => { if (active) setCompany(data) })
      .catch((err) => { if (active) setError(err.message || 'Could not load this company.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [id])

  const website = safeWebsite(company?.website)
  const place = company ? [company.city, company.country].filter(Boolean).join(', ') : ''

  return (
    <div className="site-shell" dir={isArabic ? 'rtl' : 'ltr'}><Navbar />
      <main className="listing-page">
        <a className="text-link" href="/companies">← {t.back}</a>
        {loading ? <p className="listing-empty" role="status">{t.loading}</p> : error ? <div className="listing-error" role="alert"><p>{error}</p><button className="secondary-button" onClick={retry}>{isArabic ? 'أعد المحاولة' : 'Try again'}</button></div> : !company ? <p className="listing-empty">{t.unavailable}</p> : (
          <article className="job-detail-card">
            <div className="company-detail-heading"><CompanyLogo name={company.name} logoUrl={company.logo_url} size="large" /><div><span className="section-kicker">{company.slug}</span><h1>{company.name}</h1></div></div>
            {place && <p><strong>{t.location}: </strong>{place}</p>}
            {company.description && <div className="job-description">{company.description}</div>}
            {website && <a className="primary-button" href={website} target="_blank" rel="noreferrer">{t.website}</a>}
          </article>
        )}
      </main>
    </div>
  )
}

export default CompanyDetails
