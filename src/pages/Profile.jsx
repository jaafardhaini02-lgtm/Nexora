import { useEffect, useState } from 'react'
import Navbar from '../components/Navbar'
import { useAuth } from '../context/auth-context'
import { useLanguage } from '../context/language-context'
import { getOwnProfile, saveOwnProfile } from '../services/profiles'

const emptyProfile = { display_name: '', avatar_url: '', bio: '', country: '', city: '', preferred_language: 'en' }
const copy = {
  en: { title: 'Your profile', intro: 'Keep your professional details up to date.', name: 'Display name', avatar: 'Profile photo URL', bio: 'About you', country: 'Country', city: 'City', language: 'Preferred language', save: 'Save profile', saving: 'Saving…', loading: 'Loading profile…', saved: 'Profile saved.', error: 'Profile could not be loaded.', retry: 'Retry loading', missing: 'No profile row is visible yet. Complete this form to create your profile.', en: 'English', ar: 'Arabic' },
  ar: { title: 'ملفك الشخصي', intro: 'حدّث معلوماتك المهنية.', name: 'الاسم المعروض', avatar: 'رابط صورة الملف الشخصي', bio: 'نبذة عنك', country: 'الدولة', city: 'المدينة', language: 'اللغة المفضلة', save: 'حفظ الملف الشخصي', saving: 'جارٍ الحفظ…', loading: 'جارٍ تحميل الملف الشخصي…', saved: 'تم حفظ الملف الشخصي.', error: 'تعذر تحميل الملف الشخصي.', en: 'الإنجليزية', ar: 'العربية' },
}

function ProfileAvatar({ src, initial }) {
  const [failed, setFailed] = useState(false)
  return (
    <div className="profile-avatar-preview" aria-hidden="true">
      <span>{initial}</span>
      {src && !failed && <img src={src} alt="" referrerPolicy="no-referrer" onError={() => setFailed(true)} />}
    </div>
  )
}

function safeAvatarUrl(value) {
  try {
    const url = new URL(value)
    return ['https:', 'http:'].includes(url.protocol) ? url.href : ''
  } catch {
    return ''
  }
}

function Profile() {
  const { user } = useAuth()
  const { language, isArabic } = useLanguage()
  const t = copy[language]
  const retryText = isArabic ? 'إعادة التحميل' : t.retry
  const missingText = isArabic ? 'لا يظهر صف لملفك حاليًا. أكمل النموذج لإنشائه.' : t.missing
  const [profile, setProfile] = useState(emptyProfile)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [profileState, setProfileState] = useState('loading')
  const avatarUrl = safeAvatarUrl(profile.avatar_url)
  const avatarInitial = Array.from(profile.display_name.trim() || '?')[0]?.toLocaleUpperCase() || '?'

  useEffect(() => {
    let active = true
    getOwnProfile().then((data) => {
      if (!active) return
      setProfileState(data ? 'ready' : 'missing')
      if (data) setProfile({ ...emptyProfile, ...data, avatar_url: data.avatar_url || '', bio: data.bio || '', country: data.country || '', city: data.city || '' })
      setError('')
    }).catch((err) => {
      if (!active) return
      if (err.code === 'AUTH_REQUIRED') window.location.replace(`/login?authRequired=1&returnTo=${encodeURIComponent('/profile')}`)
      setProfileState('error')
      setError(err.message || t.error)
    }).finally(() => {
      if (active) setLoading(false)
    })
    return () => { active = false }
  }, [user.id, t.error])

  async function retryProfileLoad() {
    setLoading(true)
    setError('')
    setNotice('')
    try {
      const data = await getOwnProfile()
      setProfileState(data ? 'ready' : 'missing')
      if (data) setProfile({ ...emptyProfile, ...data, avatar_url: data.avatar_url || '', bio: data.bio || '', country: data.country || '', city: data.city || '' })
    } catch (err) {
      if (err.code === 'AUTH_REQUIRED') window.location.replace(`/login?authRequired=1&returnTo=${encodeURIComponent('/profile')}`)
      setProfileState('error')
      setError(err.message || t.error)
    } finally { setLoading(false) }
  }

  function update(field, value) {
    setProfile((current) => ({ ...current, [field]: value }))
    setNotice('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!['ready', 'missing'].includes(profileState)) return
    setSaving(true)
    setError('')
    setNotice('')
    try {
      const saved = await saveOwnProfile(profile)
      setProfile({ ...emptyProfile, ...saved, avatar_url: saved.avatar_url || '', bio: saved.bio || '', country: saved.country || '', city: saved.city || '' })
      setProfileState('ready')
      setNotice(t.saved)
    } catch (err) {
      if (err.code === 'AUTH_REQUIRED') window.location.replace(`/login?authRequired=1&returnTo=${encodeURIComponent('/profile')}`)
      setError(err.message || t.error)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="site-shell" dir={isArabic ? 'rtl' : 'ltr'}>
      <Navbar />
      <main className="account-page">
        <header className="listing-heading"><span className="section-kicker">NEXORA / PROFILE</span><h1>{t.title}</h1><p>{t.intro}</p></header>
        {loading ? <p role="status" className="listing-empty">{t.loading}</p> : profileState === 'error' ? (
          <div className="account-form"><p className="form-error" role="alert">{error || t.error}</p><button className="secondary-button" type="button" onClick={retryProfileLoad}>{retryText}</button></div>
        ) : (
          <form className="account-form" onSubmit={handleSubmit}>
            {error && <p className="form-error" role="alert">{error}</p>}
            {profileState === 'missing' && <p className="auth-notice" role="status">{missingText}</p>}
            {notice && <p className="form-success" role="status">{notice}</p>}
            <div className="profile-photo-field">
              <ProfileAvatar key={avatarUrl} src={avatarUrl} initial={avatarInitial} />
              <label><span>{t.avatar}</span><input type="url" maxLength={2048} value={profile.avatar_url} onChange={(event) => update('avatar_url', event.target.value)} /></label>
            </div>
            <label><span>{t.name}</span><input required maxLength={100} value={profile.display_name} onChange={(event) => update('display_name', event.target.value)} /></label>
            <label><span>{t.bio}</span><textarea rows="5" maxLength={2000} value={profile.bio} onChange={(event) => update('bio', event.target.value)} /></label>
            <div className="account-form-row">
              <label><span>{t.country}</span><input maxLength={100} value={profile.country} onChange={(event) => update('country', event.target.value)} /></label>
              <label><span>{t.city}</span><input maxLength={100} value={profile.city} onChange={(event) => update('city', event.target.value)} /></label>
            </div>
            <label><span>{t.language}</span><select value={profile.preferred_language} onChange={(event) => update('preferred_language', event.target.value)}><option value="en">{t.en}</option><option value="ar">{t.ar}</option></select></label>
            <button className="primary-button" type="submit" disabled={saving || !['ready', 'missing'].includes(profileState)}>{saving ? t.saving : t.save}</button>
          </form>
        )}
      </main>
    </div>
  )
}

export default Profile
