import { useEffect, useState } from 'react'
import { useLanguage } from '../context/language-context'
import LanguageSwitcher from '../components/LanguageSwitcher'
import ThemeSwitcher from '../components/ThemeSwitcher'
import { getSession, onAuthStateChange, requestPasswordReset, updatePassword } from '../services/auth'
import { isSupabaseConfigured } from '../services/supabase'

const copy = {
  en: {
    requestTitle: 'Reset your password',
    recoveryTitle: 'Choose a new password',
    requestIntro: 'We will send a reset link if an account matches the address you provide.',
    recoveryIntro: 'Choose a new password for your Nexora account.',
    email: 'Email',
    password: 'New password',
    confirm: 'Confirm new password',
    request: 'Send reset link',
    update: 'Save new password',
    working: 'Please wait…',
    mismatch: 'The passwords do not match.',
    requestSuccess: 'If an account matches that email, a password reset link will be sent.',
    updateSuccess: 'Your password has been updated.',
    sessionMissing: 'Open the password reset link from your email, or request a new one.',
    requestError: 'The reset email could not be sent. Check the address and try again.',
    updateError: 'The password could not be updated. Request a new reset link and try again.',
    login: 'Back to login',
    requestAnother: 'Request another link',
  },
  ar: {
    requestTitle: 'إعادة تعيين كلمة المرور',
    recoveryTitle: 'اختيار كلمة مرور جديدة',
    requestIntro: 'سنرسل رابط إعادة التعيين إذا كان البريد يطابق حسابًا موجودًا.',
    recoveryIntro: 'اختر كلمة مرور جديدة لحسابك في Nexora.',
    email: 'البريد الإلكتروني',
    password: 'كلمة المرور الجديدة',
    confirm: 'تأكيد كلمة المرور الجديدة',
    request: 'إرسال رابط إعادة التعيين',
    update: 'حفظ كلمة المرور الجديدة',
    working: 'يرجى الانتظار…',
    mismatch: 'كلمتا المرور غير متطابقتين.',
    requestSuccess: 'إذا وُجد حساب بهذا البريد، فسيُرسل رابط لإعادة تعيين كلمة المرور.',
    updateSuccess: 'تم تحديث كلمة المرور.',
    sessionMissing: 'افتح رابط إعادة التعيين المرسل إلى بريدك، أو اطلب رابطًا جديدًا.',
    requestError: 'تعذر إرسال رسالة إعادة التعيين. تحقق من البريد وحاول مجددًا.',
    updateError: 'تعذر تحديث كلمة المرور. اطلب رابطًا جديدًا ثم حاول مجددًا.',
    login: 'العودة إلى تسجيل الدخول',
    requestAnother: 'طلب رابط جديد',
  },
}

function PasswordReset() {
  const { isArabic } = useLanguage()
  const t = copy[isArabic ? 'ar' : 'en']
  const requesting = new URLSearchParams(window.location.search).get('mode') === 'request'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [hasSession, setHasSession] = useState(false)
  const [checkingSession, setCheckingSession] = useState(!requesting)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    if (requesting || !isSupabaseConfigured) return undefined
    let active = true
    const { data } = onAuthStateChange((_event, session) => {
      if (active) setHasSession(Boolean(session))
    })

    getSession()
      .then(({ data: result, error: sessionError }) => {
        if (sessionError) throw sessionError
        if (active) setHasSession(Boolean(result.session))
      })
      .catch(() => {
        if (active) setHasSession(false)
      })
      .finally(() => {
        if (active) setCheckingSession(false)
      })

    return () => {
      active = false
      data.subscription.unsubscribe()
    }
  }, [requesting])

  async function handleSubmit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setNotice('')
    try {
      if (requesting) {
        const { error: requestError } = await requestPasswordReset(email.trim())
        if (requestError) throw requestError
        setNotice(t.requestSuccess)
      } else {
        if (password !== confirmation) {
          setError(t.mismatch)
          return
        }
        const { error: updateError } = await updatePassword(password)
        if (updateError) throw updateError
        setNotice(t.updateSuccess)
        setPassword('')
        setConfirmation('')
      }
    } catch {
      setError(requesting ? t.requestError : t.updateError)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="auth-page" dir={isArabic ? 'rtl' : 'ltr'}>
      <section className="auth-card" aria-labelledby="password-reset-title">
        <div className="auth-preferences"><LanguageSwitcher /><ThemeSwitcher /></div>
        <a className="brand auth-brand" href="/" aria-label="Nexora home"><span className="brand-mark" aria-hidden="true">N</span><span>Nexora<span className="brand-dot">.</span></span></a>
        <h1 id="password-reset-title">{requesting ? t.requestTitle : t.recoveryTitle}</h1>
        <p className="auth-intro">{requesting ? t.requestIntro : t.recoveryIntro}</p>
        {requesting ? (
          <form className="auth-form" onSubmit={handleSubmit}>
            <label>{t.email}<input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} /></label>
            {error && <p className="auth-error" role="alert">{error}</p>}
            {notice && <p className="auth-success" role="status">{notice}</p>}
            <button className="primary-button auth-submit" type="submit" disabled={busy}>{busy ? t.working : t.request}</button>
          </form>
        ) : checkingSession && isSupabaseConfigured ? (
          <p role="status">{t.working}</p>
        ) : hasSession ? (
          <form className="auth-form" onSubmit={handleSubmit}>
            <label>{t.password}<input type="password" autoComplete="new-password" minLength={8} required value={password} onChange={(event) => setPassword(event.target.value)} /></label>
            <label>{t.confirm}<input type="password" autoComplete="new-password" minLength={8} required value={confirmation} onChange={(event) => setConfirmation(event.target.value)} /></label>
            {error && <p className="auth-error" role="alert">{error}</p>}
            {notice && <p className="auth-success" role="status">{notice}</p>}
            <button className="primary-button auth-submit" type="submit" disabled={busy}>{busy ? t.working : t.update}</button>
          </form>
        ) : (
          <div className="auth-form">
            <p className="auth-error" role="alert">{t.sessionMissing}</p>
            <a className="primary-button auth-submit" href="/reset-password?mode=request">{t.requestAnother}</a>
          </div>
        )}
        <p className="auth-switch"><a href="/login">{t.login}</a></p>
      </section>
    </main>
  )
}

export default PasswordReset
