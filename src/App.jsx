import { lazy, useEffect, useState } from 'react'
import './App.css'
import './design-system.css'
import HomePage from './pages/HomePage'
import ProtectedRoute from './components/ProtectedRoute'
import Navbar from './components/Navbar'
import { useLanguage } from './context/language-context'
import { decodeRouteSegment } from './utils/routeParams'

const Login = lazy(() => import('./pages/Login'))
const Register = lazy(() => import('./pages/Register'))
const PasswordReset = lazy(() => import('./pages/PasswordReset'))
const Jobs = lazy(() => import('./pages/Jobs'))
const JobDetails = lazy(() => import('./pages/JobDetails'))
const Applications = lazy(() => import('./pages/Applications'))
const SavedJobs = lazy(() => import('./pages/SavedJobs'))
const Profile = lazy(() => import('./pages/Profile'))
const Skills = lazy(() => import('./pages/Skills'))
const Companies = lazy(() => import('./pages/Companies'))
const CompanyDetails = lazy(() => import('./pages/CompanyDetails'))
const Learning = lazy(() => import('./pages/Learning'))
const CourseDetails = lazy(() => import('./pages/CourseDetails'))
const MyLearning = lazy(() => import('./pages/MyLearning'))
const CompanyDashboard = lazy(() => import('./pages/CompanyDashboard'))
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'))
const CareerAssistant = lazy(() => import('./pages/CareerAssistant'))
const Projects = lazy(() => import('./pages/Projects'))
const Notifications = lazy(() => import('./pages/Notifications'))

function App() {
  const { language, isArabic } = useLanguage()
  const [pathname, setPathname] = useState(window.location.pathname)

  useEffect(() => {
    const onPopState = () => setPathname(window.location.pathname)
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  if (pathname === '/') return <HomePage />
  if (pathname === '/login') return <Login />
  if (pathname === '/register') return <Register />
  if (pathname === '/reset-password') return <PasswordReset />
  if (pathname === '/jobs') return <Jobs />
  const jobMatch = pathname.match(/^\/jobs\/([^/]+)$/)
  if (jobMatch) {
    const id = decodeRouteSegment(jobMatch[1])
    if (id !== null) return <JobDetails id={id} />
  }
  if (pathname === '/companies') return <Companies />
  const companyMatch = pathname.match(/^\/companies\/([^/]+)$/)
  if (companyMatch) {
    const id = decodeRouteSegment(companyMatch[1])
    if (id !== null) return <CompanyDetails id={id} />
  }
  if (pathname === '/learning') return <Learning />
  const courseMatch = pathname.match(/^\/learning\/([^/]+)$/)
  if (courseMatch) {
    const id = decodeRouteSegment(courseMatch[1])
    if (id !== null) return <CourseDetails id={id} />
  }
  if (pathname === '/profile') return <ProtectedRoute language={language}><Profile /></ProtectedRoute>
  if (pathname === '/skills') return <ProtectedRoute language={language}><Skills /></ProtectedRoute>
  if (pathname === '/applications') return <ProtectedRoute language={language}><Applications /></ProtectedRoute>
  if (pathname === '/saved-jobs') return <ProtectedRoute language={language}><SavedJobs /></ProtectedRoute>
  if (pathname === '/my-learning') return <ProtectedRoute language={language}><MyLearning /></ProtectedRoute>
  if (pathname === '/company-dashboard') return <ProtectedRoute language={language}><CompanyDashboard /></ProtectedRoute>
  if (pathname === '/admin-dashboard') return <ProtectedRoute language={language} requiredAccountType="admin"><AdminDashboard /></ProtectedRoute>
  if (pathname === '/career-assistant') return <ProtectedRoute language={language}><CareerAssistant /></ProtectedRoute>
  if (pathname === '/projects') return <ProtectedRoute language={language}><Projects /></ProtectedRoute>
  if (pathname === '/notifications') return <ProtectedRoute language={language}><Notifications /></ProtectedRoute>

  return (
    <div className="site-shell" dir={isArabic ? 'rtl' : 'ltr'}>
      <Navbar />
      <main className="not-found">
        <p className="section-kicker">404</p>
        <h1>{isArabic ? 'الصفحة غير موجودة' : 'Page not found'}</h1>
        <p>{isArabic ? 'قد يكون الرابط غير صحيح أو أن الصفحة لم تعد متاحة.' : 'The link may be incorrect, or this page may no longer be available.'}</p>
        <a className="primary-button" href="/">{isArabic ? 'العودة إلى الرئيسية' : 'Back to home'}</a>
      </main>
    </div>
  )
}

export default App
