import { useEffect } from 'react'
import { useAuth } from '../context/auth-context'

function ProtectedRoute({ children, language = 'en' }) {
  const { session, loading } = useAuth()
  const isArabic = language === 'ar'

  useEffect(() => {
    if (!loading && !session) {
      window.location.replace(`/login?authRequired=1&returnTo=${encodeURIComponent(`${window.location.pathname}${window.location.search}`)}`)
    }
  }, [loading, session])

  if (loading) {
    return (
      <main className="auth-page" dir={isArabic ? 'rtl' : 'ltr'}>
        <p role="status">{isArabic ? 'جارٍ التحقق من الجلسة…' : 'Checking your session…'}</p>
      </main>
    )
  }

  if (!session) return null

  return children
}

export default ProtectedRoute
