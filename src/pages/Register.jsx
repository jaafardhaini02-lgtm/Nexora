import { useState } from 'react'
import { useAuth } from '../context/auth-context'
import { useLanguage } from '../context/language-context'
import LanguageSwitcher from '../components/LanguageSwitcher'
import ThemeSwitcher from '../components/ThemeSwitcher'
import GoogleAuthOption from '../components/GoogleAuthOption'

const copy = {
  en: {
    title: 'Create your account', intro: 'Create an account to manage your profile, applications, and learning.', email: 'Email', password: 'Password', confirm: 'Confirm password',
    submit: 'Create account', working: 'Creating account…', login: 'Already have an account? Log in',
    mismatch: 'Passwords do not match.', success: 'If registration was accepted, check your email for confirmation instructions.',
    configured: 'Check your Supabase frontend settings before creating an account.',
    google: 'Continue with Google', googleWorking: 'Connecting to Google…', or: 'or',
    googleError: 'Google sign-in could not be completed. Check your connection and try again.',
  },
  ar: {
    title: 'أنشئ حسابك', intro: 'أنشئ حسابًا لإدارة ملفك وطلباتك وتعلّمك.', email: 'البريد الإلكتروني', password: 'كلمة المرور', confirm: 'تأكيد كلمة المرور',
    submit: 'إنشاء حساب', working: 'جارٍ إنشاء الحساب…', login: 'لديك حساب؟ سجّل الدخول',
    mismatch: 'كلمتا المرور غير متطابقتين.', success: 'إذا تم قبول طلب التسجيل، فتحقق من بريدك الإلكتروني للحصول على تعليمات التأكيد.',
    configured: 'تحقق من إعدادات Supabase للواجهة قبل إنشاء الحساب.',
    google: 'المتابعة باستخدام Google', googleWorking: 'جارٍ الاتصال بـ Google…', or: 'أو',
    googleError: 'تعذّر إكمال تسجيل الدخول عبر Google. تحقّق من اتصالك وحاول مجددًا.',
  },
}

function Register() {
  const { isArabic } = useLanguage()
  const t = copy[isArabic ? 'ar' : 'en']
  const { signUp, signInWithGoogle, configurationError } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [googleBusy, setGoogleBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function handleGoogleSignIn() {
    setError('')
    setSuccess('')
    setGoogleBusy(true)
    try {
      const callback = new URL('/login', window.location.origin)
      callback.searchParams.set('oauth', 'google')
      callback.searchParams.set('returnTo', '/')
      const { error: authError } = await signInWithGoogle({ redirectTo: callback.href })
      if (authError) throw authError
    } catch {
      setError(t.googleError)
      setGoogleBusy(false)
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSuccess('')
    if (password !== confirmPassword) {
      setError(t.mismatch)
      return
    }

    setBusy(true)
    try {
      const { data, error: authError } = await signUp({ email: email.trim(), password })
      if (authError) throw authError
      if (data.session) {
        window.location.assign('/')
        return
      }
      setSuccess(t.success)
    } catch (authError) {
      setError(authError.message || (isArabic ? 'تعذر إنشاء الحساب.' : 'Could not create the account.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="auth-page" dir={isArabic ? 'rtl' : 'ltr'}>
      <section className="auth-card" aria-labelledby="register-title">
        <div className="auth-preferences"><LanguageSwitcher /><ThemeSwitcher /></div>
        <a className="brand auth-brand" href="/" aria-label="Nexora home"><span className="brand-mark" aria-hidden="true">N</span><span>Nexora<span className="brand-dot">.</span></span></a>
        <h1 id="register-title">{t.title}</h1>
        <p className="auth-intro">{t.intro}</p>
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
          <label>{t.password}<input type="password" autoComplete="new-password" minLength={6} required value={password} onChange={(event) => setPassword(event.target.value)} /></label>
          <label>{t.confirm}<input type="password" autoComplete="new-password" minLength={6} required value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} /></label>
          {configurationError && <p className="auth-error" role="alert">{t.configured}</p>}
          {error && <p className="auth-error" role="alert">{error}</p>}
          {success && <p className="auth-success" role="status">{success}</p>}
          <button className="primary-button auth-submit" type="submit" disabled={busy || googleBusy || Boolean(configurationError)}>
            {busy ? t.working : t.submit}
          </button>
        </form>
        <p className="auth-switch"><a href="/login">{t.login}</a></p>
      </section>
    </main>
  )
}

export default Register
