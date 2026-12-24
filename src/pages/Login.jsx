import { useEffect, useState } from 'react'
import { useAuth } from '../context/auth-context'
import { useLanguage } from '../context/language-context'
import LanguageSwitcher from '../components/LanguageSwitcher'
import ThemeSwitcher from '../components/ThemeSwitcher'
import GoogleAuthOption from '../components/GoogleAuthOption'
import { safePostLoginPath } from '../services/accountResolution'

const copy = {
  en: {
    title: 'Welcome back', intro: 'Sign in to continue to your Nexora workspace.', email: 'Email', password: 'Password', submit: 'Log in',
    working: 'Signing in…', register: 'Create an account', forgot: 'Forgot your password?',
    google: 'Continue with Google', googleWorking: 'Connecting to Google…', or: 'or',
    googleCancelled: 'Google sign-in was cancelled. You can try again or use your email and password.',
    googleError: 'Google sign-in could not be completed. Check your connection and try again.',
    configured: 'Check your Supabase frontend settings before signing in.',
    accountLoading: 'Checking your Nexora account and dashboard…',
    sessionRestoreError: 'We could not restore a previous session. You can sign in again.',
    storageWarning: 'This browser is blocking persistent storage. Your session may not survive closing or reloading this page.',
  },
  ar: {
    accountLoading: 'جاري التحقق من نوع حسابك ولوحة التحكم…',
    title: 'مرحبًا بعودتك', intro: 'سجّل الدخول للمتابعة إلى مساحة عملك في Nexora.', email: 'البريد الإلكتروني', password: 'كلمة المرور', submit: 'تسجيل الدخول',
    working: 'جارٍ تسجيل الدخول…', register: 'إنشاء حساب', forgot: 'هل نسيت كلمة المرور؟',
    configured: 'تحقق من إعدادات Supabase للواجهة قبل تسجيل الدخول.',
    sessionRestoreError: 'تعذر استعادة الجلسة السابقة. يمكنك تسجيل الدخول مجددًا.',
    storageWarning: 'يحظر هذا المتصفح التخزين الدائم. قد لا تستمر جلستك بعد إغلاق الصفحة أو إعادة تحميلها.',
    google: 'المتابعة باستخدام Google', googleWorking: 'جارٍ الاتصال بـ Google…', or: 'أو',
    googleCancelled: 'تم إلغاء تسجيل الدخول عبر Google. يمكنك المحاولة مجددًا أو استخدام بريدك وكلمة المرور.',
    googleError: 'تعذّر إكمال تسجيل الدخول عبر Google. تحقق من اتصالك وحاول مجددًا.',
  },
}

function Login() {
  const { isArabic } = useLanguage()
  const t = copy[isArabic ? 'ar' : 'en']
  const { signIn, signInWithGoogle, user, loading: authLoading, accountResolution, refreshAccount, configurationError, sessionRestoreError, authStoragePersistent } = useAuth()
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
  const accountResolutionError = isGoogleReturn && accountResolution.status === 'error'
    ? accountResolution.error?.message || t.configured
    : ''

  function returnDestination() {
    const returnTo = searchParams.get('returnTo')
    if (!returnTo) return null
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
    if (!isGoogleReturn || googleError || authLoading || !user) return
    if (accountResolution.status === 'error') return
    if (accountResolution.status === 'ready') {
      const target = safePostLoginPath(accountResolution.account, destination)
      if (target) window.location.replace(target)
    }
  }, [isGoogleReturn, googleError, authLoading, user, accountResolution, destination])

  function oauthRedirectUrl() {
    const callback = new URL('/login', window.location.origin)
    callback.searchParams.set('oauth', 'google')
    if (destination) callback.searchParams.set('returnTo', destination)
    return callback.href
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      const { error: authError, accountResolution: resolved } = await signIn({ email: email.trim(), password })
      if (authError) throw authError
      const account = resolved || await refreshAccount()
      if (account.status !== 'ready') throw new Error(account.error?.message || t.accountLoading)
      const target = safePostLoginPath(account.account, destination)
      if (!target) throw new Error(t.accountLoading)
      window.location.assign(target)
    } catch (authError) {
      console.warn('[Nexora auth] Password sign-in failed.', {
        code: typeof authError?.code === 'string' ? authError.code : null,
        status: Number.isInteger(authError?.status) ? authError.status : null,
      })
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
    } catch (authError) {
      console.warn('[Nexora auth] Google sign-in could not start.', {
        code: typeof authError?.code === 'string' ? authError.code : null,
        status: Number.isInteger(authError?.status) ? authError.status : null,
      })
      setError(t.googleError)
      setGoogleBusy(false)
    }
  }

  return (
    <main className="auth-page" dir={isArabic ? 'rtl' : 'ltr'}>
      <section className="auth-card" aria-labelledby="login-title">
        <div className="auth-preferences"><LanguageSwitcher /><ThemeSwitcher /></div>
        <a className="brand auth-brand" href="/" aria-label="Nexora home"><span className="brand-mark" aria-hidden="true">N</span><span>Nexora<span className="brand-dot">.</span></span></a>
        <h1 id="login-title">{t.title}</h1>
        <p className="auth-intro">{t.intro}</p>
        {authRequired && <p className="auth-notice" role="status">{isArabic ? 'سجّل الدخول لمتابعة هذه الصفحة. ربما انتهت جلستك.' : 'Sign in to continue. Your session may have expired.'}</p>}
        {sessionRestoreError && <p className="auth-notice" role="status">{t.sessionRestoreError}</p>}
        {!authStoragePersistent && <p className="auth-notice" role="status">{t.storageWarning}</p>}
        {((authLoading && isGoogleReturn && !googleError) || (isGoogleReturn && accountResolution.status === 'loading')) && <p className="auth-notice" role="status">{t.accountLoading}</p>}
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
          {(error || oauthCallbackMessage || accountResolutionError || configurationError) && <p className="auth-error" role="alert">{error || oauthCallbackMessage || accountResolutionError || t.configured}</p>}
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
