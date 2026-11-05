import Navbar from './Navbar'
import { useLanguage } from '../context/language-context'

function FeatureAccessNotice({ copy }) {
  const { language, isArabic } = useLanguage()
  const text = copy[language]
  return <div className="site-shell" dir={isArabic ? 'rtl' : 'ltr'}>
    <Navbar />
    <main className="account-page">
      <header className="listing-heading"><span className="section-kicker">{text.kicker}</span><h1>{text.title}</h1><p>{text.intro}</p></header>
      <section className="feature-access-notice" role="status"><h2>{text.heading}</h2><p>{text.reason}</p></section>
      <nav className="auth-switch" aria-label={isArabic ? 'التنقل' : 'Navigation'}><a href="/profile">{text.profile}</a><span aria-hidden="true"> · </span><a href="/">{text.home}</a></nav>
    </main>
  </div>
}

export default FeatureAccessNotice
