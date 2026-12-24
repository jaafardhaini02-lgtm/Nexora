import Navbar from './Navbar'
import { useLanguage } from '../context/language-context'

const paths = {
  profile: <><circle cx="12" cy="8" r="3.5" /><path d="M5 20c.7-3.1 3.1-5 7-5s6.3 1.9 7 5" /></>,
  skills: <><path d="m12 3 2.6 5.2 5.7.8-4.1 4 .9 5.7-5.1-2.7-5.1 2.7.9-5.7-4.1-4 5.7-.8z" /></>,
  applications: <><path d="M6 3.5h8l4 4V20H6z" /><path d="M14 3.5V8h4M9 12h6M9 16h6" /></>,
  saved: <><path d="M6 4h12v17l-6-3.8L6 21z" /></>,
  learning: <><path d="M4 5.5c2.5-1.2 5.2-1 8 .5v14c-2.8-1.5-5.5-1.7-8-.5zM20 5.5c-2.5-1.2-5.2-1-8 .5v14c2.8-1.5 5.5-1.7 8-.5z" /></>,
  assistant: <><path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" /><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z" /></>,
  projects: <><rect x="4" y="4" width="16" height="16" rx="2" /><path d="M8 9h8M8 13h5" /></>,
  notifications: <><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" /></>,
}

const links = [
  { path: '/profile', key: 'profile', icon: 'profile' },
  { path: '/skills', key: 'skills', icon: 'skills' },
  { path: '/applications', key: 'applications', icon: 'applications' },
  { path: '/saved-jobs', key: 'saved', icon: 'saved' },
  { path: '/my-learning', key: 'myLearning', icon: 'learning' },
  { path: '/career-assistant', key: 'assistant', icon: 'assistant' },
  { path: '/projects', key: 'projects', icon: 'projects' },
  { path: '/notifications', key: 'notifications', icon: 'notifications' },
]

function UserWorkspace({ children }) {
  const { isArabic } = useLanguage()
  const text = isArabic
    ? { title: 'مساحة المستخدم', profile: 'الملف الشخصي', skills: 'المهارات', applications: 'طلباتي', saved: 'الوظائف المحفوظة', myLearning: 'دوراتي', assistant: 'المساعد المهني', projects: 'المشاريع', notifications: 'الإشعارات' }
    : { title: 'My workspace', profile: 'My profile', skills: 'My skills', applications: 'My applications', saved: 'Saved jobs', myLearning: 'My learning', assistant: 'Career assistant', projects: 'Projects', notifications: 'Notifications' }
  const currentPath = window.location.pathname

  return (
    <div className="site-shell" dir={isArabic ? 'rtl' : 'ltr'}>
      <Navbar />
      <div className="user-workspace-layout">
        <aside className="user-workspace-sidebar">
          <p className="user-workspace-title">{text.title}</p>
          <nav aria-label={isArabic ? 'التنقل في مساحة المستخدم' : 'User workspace navigation'}>
            {links.map(({ path, key, icon }) => (
              <a href={path} key={path} aria-current={currentPath === path ? 'page' : undefined}>
                <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[icon]}</svg>
                <span>{text[key]}</span>
              </a>
            ))}
          </nav>
        </aside>
        {children}
      </div>
    </div>
  )
}

export default UserWorkspace
