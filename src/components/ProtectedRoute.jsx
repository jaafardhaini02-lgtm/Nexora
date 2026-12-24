import { useEffect } from 'react'
import { useAuth } from '../context/auth-context'

function ProtectedRoute({ children, language = 'en' }) {
  const { session, loading, accountResolution } = useAuth()
  const isArabic = language === 'ar'

  useEffect(() => {
    const expired = accountResolution.status === 'error' && accountResolution.error?.code === 'AUTH_REQUIRED'
    if (!loading && (!session || expired)) {
      window.location.replace(`/login?authRequired=1&returnTo=${encodeURIComponent(`${window.location.pathname}${window.location.search}`)}`)
    }
  }, [loading, session, accountResolution])

  if (loading) {
    return (
      <main className="auth-page" dir={isArabic ? 'rtl' : 'ltr'}>
        <p role="status">{isArabic ? 'جارٍ التحقق من الجلسة…' : 'Checking your session…'}</p>
      </main>
    )
  }

  if (!session) return null

  const requiresAdmin = window.location.pathname === '/admin-dashboard'
  if (requiresAdmin && accountResolution.status !== 'ready') {
    const message = accountResolution.status === 'error'
      ? (isArabic ? 'تعذر التحقق من نوع الحساب. لم يتم تحميل بيانات الإدارة.' : 'Account type could not be verified. Admin data was not loaded.')
      : (isArabic ? 'جارٍ التحقق من صلاحيات الحساب…' : 'Verifying account permissions…')
    return <main className="auth-page" dir={isArabic ? 'rtl' : 'ltr'}><p role={accountResolution.status === 'error' ? 'alert' : 'status'}>{message}</p></main>
  }
  if (requiresAdmin && accountResolution.account?.accountType !== 'admin') {
    return <main className="auth-page" dir={isArabic ? 'rtl' : 'ltr'}><p className="auth-error" role="alert">{isArabic ? 'هذا الحساب لا يملك صلاحية الإدارة.' : 'This account is not authorized to access the admin dashboard.'}</p><a className="primary-button" href="/profile">{isArabic ? 'فتح الملف الشخصي' : 'Open profile'}</a></main>
  }

  return children
}

export default ProtectedRoute
