import { useState } from 'react'
import { useAuth } from '../context/auth-context'
import LanguageSwitcher from './LanguageSwitcher'
import ThemeSwitcher from './ThemeSwitcher'
import { useLanguage } from '../context/language-context'

function Navbar() {
  const { isArabic } = useLanguage()
  const { user, signOut } = useAuth()
  const [signOutError, setSignOutError] = useState('')
  const text = isArabic
    ? { home: 'الرئيسية', jobs: 'الوظائف', learning: 'التعلّم', companies: 'الشركات', assistant: 'المساعد المهني', account: 'حسابي', profile: 'الملف الشخصي', skills: 'المهارات', applications: 'طلباتي', saved: 'الوظائف المحفوظة', myLearning: 'دوراتي', company: 'لوحة الشركة', projects: 'المشاريع', notifications: 'الإشعارات', login: 'تسجيل الدخول', signup: 'ابدأ الآن', logout: 'تسجيل الخروج' }
    : { home: 'Home', jobs: 'Find Jobs', learning: 'Learning', companies: 'Companies', assistant: 'Career assistant', account: 'My account', profile: 'Profile', skills: 'Skills', applications: 'My applications', saved: 'Saved jobs', myLearning: 'My learning', company: 'Company dashboard', projects: 'Projects', notifications: 'Notifications', login: 'Log in', signup: 'Get started', logout: 'Log out' }
  const currentPath = window.location.pathname
  const isActive = (path) => currentPath === path || currentPath.startsWith(`${path}/`)
  const initial = user?.email?.trim()?.[0]?.toLocaleUpperCase() || 'N'
  const links = [
    { path: '/#home', key: 'home', icon: 'home' },
    { path: '/jobs', key: 'jobs', icon: 'jobs' },
    { path: '/learning', key: 'learning', icon: 'learning' },
    { path: '/companies', key: 'companies', icon: 'companies' },
    { path: '/career-assistant', key: 'assistant', icon: 'assistant' },
  ]

  function NavIcon({ name }) {
    const paths = {
      home: <><path d="m3 10 9-7 9 7" /><path d="M5 9v11h14V9M9 20v-6h6v6" /></>,
      jobs: <><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18M10 12v2h4v-2" /></>,
      learning: <><path d="M4 5.5c2.5-1.2 5.2-1 8 .5v14c-2.8-1.5-5.5-1.7-8-.5zM20 5.5c-2.5-1.2-5.2-1-8 .5v14c2.8-1.5 5.5-1.7 8-.5z" /></>,
      companies: <><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M9 7h1m4 0h1M9 11h1m4 0h1M9 15h1m4 0h1M10 21v-3h4v3" /></>,
      assistant: <><path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" /><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z" /></>,
    }
    return <svg className="nav-link-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>
  }

  async function handleSignOut() {
    setSignOutError('')
    const { error } = await signOut()
    if (error) setSignOutError(error.message)
  }

  return (
    <header className="navbar">
      <a className="brand" href="/#home">
        <span className="brand-mark" aria-hidden="true">N</span>
        <span>Nexora<span className="brand-dot">.</span></span>
      </a>
      <nav className="nav-links" aria-label={isArabic ? 'التنقل الرئيسي' : 'Main navigation'}>
        {links.map(({ path, key, icon }) => (
          <a href={path} key={key} aria-current={(key === 'home' ? currentPath === '/' : isActive(path)) ? 'page' : undefined}>
            <NavIcon name={icon} /><span>{text[key]}</span>
          </a>
        ))}
      </nav>
      <div className="nav-actions">
        <LanguageSwitcher />
        <ThemeSwitcher />
        {user ? (
          <details className="nav-account-menu">
            <summary aria-label={text.account}><span className="nav-account-avatar" aria-hidden="true">{initial}</span><span className="nav-account-label">{text.account}</span></summary>
            <div className="nav-account-panel">
              <a href="/profile">{text.profile}</a>
              <a href="/skills">{text.skills}</a>
              <a href="/applications">{text.applications}</a>
              <a href="/saved-jobs">{text.saved}</a>
              <a href="/my-learning">{text.myLearning}</a>
              <a href="/company-dashboard">{text.company}</a>
              <a href="/projects">{text.projects}</a>
              <a href="/notifications">{text.notifications}</a>
              <button className="logout-button" type="button" onClick={handleSignOut}>{text.logout}</button>
            </div>
          </details>
        ) : (
          <>
            <a className="login-button" href="/login">{text.login}</a>
            <a className="primary-button nav-cta" href="/register">{text.signup}</a>
          </>
        )}
      </div>
      {signOutError && <span className="nav-error" role="alert">{signOutError}</span>}
    </header>
  )
}

export default Navbar
