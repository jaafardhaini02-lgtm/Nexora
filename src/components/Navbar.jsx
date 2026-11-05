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

  async function handleSignOut() {
    setSignOutError('')
    const { error } = await signOut()
    if (error) setSignOutError(error.message)
  }

  return (
    <header className="navbar">
      <a className="brand" href="/#home">
        <span className="brand-mark">N</span>
        <span>Nexora<span className="brand-dot">.</span></span>
      </a>
      <nav className="nav-links" aria-label={isArabic ? 'التنقل الرئيسي' : 'Main navigation'}>
        <a href="/#home" aria-current={currentPath === '/' ? 'page' : undefined}>{text.home}</a>
        <a href="/jobs" aria-current={isActive('/jobs') ? 'page' : undefined}>{text.jobs}</a>
        <a href="/learning" aria-current={isActive('/learning') ? 'page' : undefined}>{text.learning}</a>
        <a href="/companies" aria-current={isActive('/companies') ? 'page' : undefined}>{text.companies}</a>
        <a href="/career-assistant" aria-current={isActive('/career-assistant') ? 'page' : undefined}>{text.assistant}</a>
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
