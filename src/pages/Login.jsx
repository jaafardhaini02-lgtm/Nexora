import { useEffect, useState } from 'react'
import { useAuth } from '../context/auth-context'
import { useLanguage } from '../context/language-context'
import LanguageSwitcher from '../components/LanguageSwitcher'
import ThemeSwitcher from '../components/ThemeSwitcher'
import GoogleAuthOption from '../components/GoogleAuthOption'

const copy = {
  en: {
    title: 'Welcome back', email: 'Email', password: 'Password', submit: 'Log in',
    working: 'Signing in…', register: 'Create an account', forgot: 'Forgot your password?',
    google: 'Continue with Google', googleWorking: 'Connecting to Google…', or: 'or',
    googleCancelled: 'Google sign-in was cancelled. You can try again or use your email and password.',
    googleError: 'Google sign-in could not be completed. Check your connection and try again.',
    configured: 'Check your Supabase frontend settings before signing in.',
  },
  ar: {
    title: 'مرحبًا بعودتك', email: 'البريد الإلكتروني', password: 'كلمة المرور', submit: 'تسجيل الدخول',
    working: 'جارٍ تسجيل الدخول…', register: 'إنشاء حساب', forgot: 'هل نسيت كلمة المرور؟',
    configured: 'تحقق من إعدادات Supabase للواجهة قبل تسجيل الدخول.',
    google: 'المتابعة باستخدام Google', googleWorking: 'جارٍ الاتصال بـ Google…', or: 'أو',
    googleCancelled: 'تم إلغاء تسجيل الدخول عبر Google. يمكنك المحاولة مجددًا أو استخدام بريدك وكلمة المرور.',
    googleError: 'تعذّر إكمال تسجيل الدخول عبر Google. تحقق من اتصالك وحاول مجددًا.',
  },
}

function Login() {
  const { isArabic } = useLanguage()
  const t = copy[isArabic ? 'ar' : 'en']
  const { signIn, signInWithGoogle, user, loading: authLoading, configurationError } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [googleBusy, setGoogleBusy] = useState(false)
  const [error, setError] = useState('')
  const searchParams = new URLSearchParams(window.location.search)
  const authRequired = searchParams.get('authRequired') === '1'
  const isGoogleReturn = searchParams.get('oauth') === 'google'
  const googleError = searchParams.get('error')
  const oauthCallbackMessage = googleError
    ? googleError === 'access_denied' ? t.googleCancelled : t.googleError
    : ''

  function returnDestination() {
    const returnTo = searchParams.get('returnTo')
    if (!returnTo) return '/'
    try {
      const target = new URL(returnTo, window.location.origin)
      if (target.origin !== window.location.origin || target.pathname === '/login') return '/'
      return `${target.pathname}${target.search}${target.hash}`
    } catch {
      return '/'
    }
  }

  const destination = returnDestination()

  useEffect(() => {
    if (isGoogleReturn && !googleError && !authLoading && user) {
      window.location.replace(destination)
    }
  }, [isGoogleReturn, googleError, authLoading, user, destination])

  function oauthRedirectUrl() {
    const callback = new URL('/login', window.location.origin)
    callback.searchParams.set('oauth', 'google')
    callback.searchParams.set('returnTo', destination)
    return callback.href
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      const { error: authError } = await signIn({ email: email.trim(), password })
      if (authError) throw authError
      window.location.assign(destination)
    } catch (authError) {
      setError(authError.message || (isArabic ? 'تعذر تسجيل الدخول.' : 'Could not sign in.'))
    } finally {
      setBusy(false)
    }
  }

  async function handleGoogleSignIn() {
    setError('')
    setGoogleBusy(true)
    try {
      const { error: authError } = await signInWithGoogle({ redirectTo: oauthRedirectUrl() })
      if (authError) throw authError
    } catch {
      setError(t.googleError)
      setGoogleBusy(false)
    }
  }

  return (
    <main className="auth-page" dir={isArabic ? 'rtl' : 'ltr'}>
      <section className="auth-card" aria-labelledby="login-title">
        <div className="auth-preferences"><LanguageSwitcher /><ThemeSwitcher /></div>
        <a className="brand auth-brand" href="/" aria-label="Nexora home">Nexora<span className="brand-dot">.</span></a>
        <h1 id="login-title">{t.title}</h1>
        {authRequired && <p className="auth-notice" role="status">{isArabic ? 'سجّل الدخول لمتابعة هذه الصفحة. ربما انتهت جلستك.' : 'Sign in to continue. Your session may have expired.'}</p>}
        {authLoading && isGoogleReturn && !googleError && <p className="auth-notice" role="status">{t.googleWorking}</p>}
        <GoogleAuthOption
          label={t.google}
          loadingLabel={t.googleWorking}
          dividerLabel={t.or}
          loading={googleBusy}
          disabled={busy || Boolean(configurationError)}
          onClick={handleGoogleSignIn}
        />
        <form className="auth-form" onSubmit={handleSubmit}>
          <label>{t.email}<input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} /></label>
          <label>{t.password}<input type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} /></label>
          {(error || oauthCallbackMessage || configurationError) && <p className="auth-error" role="alert">{error || oauthCallbackMessage || t.configured}</p>}
          <button className="primary-button auth-submit" type="submit" disabled={busy || googleBusy || Boolean(configurationError)}>
            {busy ? t.working : t.submit}
          </button>
        </form>
        <p className="auth-switch"><a href="/reset-password?mode=request">{t.forgot}</a></p>
        <p className="auth-switch"><a href="/register">{t.register}</a></p>
      </section>
    </main>
  )
}

export default Login
