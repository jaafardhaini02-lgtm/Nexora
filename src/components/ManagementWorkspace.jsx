import Navbar from './Navbar'
import { useLanguage } from '../context/language-context'

const iconPaths = {
  overview: <><rect x="3" y="3" width="8" height="8" rx="1.5" /><rect x="13" y="3" width="8" height="5" rx="1.5" /><rect x="13" y="10" width="8" height="11" rx="1.5" /><rect x="3" y="13" width="8" height="8" rx="1.5" /></>,
  company: <><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M9 7h1m4 0h1M9 11h1m4 0h1M10 21v-3h4v3" /></>,
  jobs: <><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18" /></>,
  applications: <><path d="M6 3.5h8l4 4V20H6z" /><path d="M14 3.5V8h4M9 12h6M9 16h6" /></>,
  review: <><path d="m5 12 4 4L19 6" /><circle cx="12" cy="12" r="9" /></>,
}

function ManagementWorkspace({ variant, children }) {
  const { isArabic } = useLanguage()
  const companyLinks = isArabic
    ? [
      { href: '/company-dashboard', label: 'لوحة الشركة', icon: 'overview', current: true },
      { href: '#company-request', label: 'طلب الشركة', icon: 'company' },
      { href: '#company-list', label: 'شركاتي ووظائفي', icon: 'jobs' },
    ]
    : [
      { href: '/company-dashboard', label: 'Company dashboard', icon: 'overview', current: true },
      { href: '#company-request', label: 'Company request', icon: 'company' },
      { href: '#company-list', label: 'My companies and jobs', icon: 'jobs' },
    ]
  const adminLinks = isArabic
    ? [
      { href: '#admin-overview', label: 'نظرة عامة', icon: 'overview' },
      { href: '#admin-applications', label: 'طلبات التوظيف', icon: 'applications' },
      { href: '#admin-company-review', label: 'مراجعة الشركات', icon: 'company' },
      { href: '#admin-job-review', label: 'نشر الوظائف', icon: 'review' },
    ]
    : [
      { href: '#admin-overview', label: 'Overview', icon: 'overview' },
      { href: '#admin-applications', label: 'Applications', icon: 'applications' },
      { href: '#admin-company-review', label: 'Company review', icon: 'company' },
      { href: '#admin-job-review', label: 'Job publication', icon: 'review' },
    ]
  const isCompany = variant === 'company'
  const links = isCompany ? companyLinks : adminLinks
  const title = isArabic ? (isCompany ? 'مساحة الشركة' : 'مساحة الإدارة') : (isCompany ? 'Employer workspace' : 'Administration')
  const currentPath = window.location.pathname

  return (
    <div className="site-shell" dir={isArabic ? 'rtl' : 'ltr'}>
      <Navbar />
      <div className="management-workspace-layout">
        <aside className="management-workspace-sidebar">
          <p className="management-workspace-title">{title}</p>
          <nav aria-label={title}>
            {links.map((link) => (
              <a href={link.href} key={link.href} aria-current={link.current || link.href === currentPath || (!isCompany && link.icon === 'overview' && currentPath === '/admin-dashboard') ? 'page' : undefined}>
                <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{iconPaths[link.icon]}</svg>
                <span>{link.label}</span>
              </a>
            ))}
          </nav>
        </aside>
        {children}
      </div>
    </div>
  )
}

export default ManagementWorkspace
