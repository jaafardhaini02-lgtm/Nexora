import UserWorkspace from './UserWorkspace'
import { useLanguage } from '../context/language-context'

function FeatureAccessNotice({ copy }) {
  const { language, isArabic } = useLanguage()
  const text = copy[language]
  return <UserWorkspace>
    <main className="account-page">
      <header className="listing-heading"><span className="section-kicker">{text.kicker}</span><h1>{text.title}</h1><p>{text.intro}</p></header>
      <section className="feature-access-notice" role="status" aria-labelledby="feature-access-heading">
        <span className="feature-access-status">{text.unavailableLabel}</span>
        <h2 id="feature-access-heading">{text.heading}</h2>
        <p>{text.reason}</p>
      </section>
      <nav className="auth-switch" aria-label={isArabic ? 'التنقل' : 'Navigation'}><a href="/profile">{text.profile}</a><span aria-hidden="true"> · </span><a href="/">{text.home}</a></nav>
    </main>
  </UserWorkspace>
}

export default FeatureAccessNotice
