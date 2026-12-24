import { useEffect, useState } from 'react'
import UserWorkspace from '../components/UserWorkspace'
import { useAuth } from '../context/auth-context'
import { useLanguage } from '../context/language-context'
import { getOwnProfile, saveOwnProfile } from '../services/profiles'
import { loadOwnProfile } from '../services/profileLoading'
import { getOwnSkills, getSkillOptions } from '../services/skills'
import careerOrbitIllustration from '../assets/career-orbit-illustration.webp'

const emptyProfile = { display_name: '', avatar_url: '', bio: '', country: '', city: '', preferred_language: 'en' }
const copy = {
  en: {
    title: 'Your professional profile', intro: 'Your professional identity, maintained by you.',
    name: 'Display name', avatar: 'Profile photo URL', bio: 'Professional overview', country: 'Country', city: 'City', language: 'Preferred language',
    save: 'Save profile', saving: 'Saving…', loading: 'Loading your profile…', saved: 'Profile saved.', error: 'Profile could not be loaded.', retry: 'Retry loading', missing: 'No profile row is visible yet. Complete this form to create your profile.', en: 'English', ar: 'Arabic',
    unnamed: 'Add your name', noLocation: 'Add your location to help employers understand where you are based.', edit: 'Edit profile', completion: 'Profile essentials', completionHelp: 'Based on your name, photo, overview, city, and country.', fieldsComplete: (count) => `${count} of 5 fields`,
    overview: 'Professional overview', overviewEmpty: 'Add a short overview to introduce your experience and the work you want to pursue.',
    skills: 'Skills', skillsIntro: 'Skills you have added to your profile.', skillLoading: 'Loading your skills…', skillsEmpty: 'No skills added yet. Add the skills you want employers to notice.', skillsError: 'Your skills could not be loaded.', selfReported: 'Self-reported', proficiency: { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced', expert: 'Expert' },
    manageSkills: 'Manage skills', privacyTitle: 'Profile privacy', privacyText: 'This is your signed-in workspace. Email and phone details are not included in this profile view.',
    workspaceTitle: 'Career workspace', learning: 'My learning', jobs: 'Explore jobs', projects: 'Portfolio status', projectsNote: 'Project entries are not enabled in this workspace yet.', open: 'Open',
    photoHint: 'Use a trusted image URL. The photo preview updates as you edit.', profileError: 'Profile could not be loaded.',
  },
  ar: {
    title: 'ملفك المهني', intro: 'هويتك المهنية، وتبقى تحت إدارتك.',
    name: 'الاسم المعروض', avatar: 'رابط صورة الملف الشخصي', bio: 'نبذة مهنية', country: 'الدولة', city: 'المدينة', language: 'اللغة المفضلة',
    save: 'حفظ الملف الشخصي', saving: 'جارٍ الحفظ…', loading: 'جارٍ تحميل ملفك…', saved: 'تم حفظ الملف الشخصي.', error: 'تعذر تحميل الملف الشخصي.', retry: 'إعادة التحميل', missing: 'لا يظهر صف لملفك حاليًا. أكمل النموذج لإنشائه.', en: 'الإنجليزية', ar: 'العربية',
    unnamed: 'أضف اسمك', noLocation: 'أضف موقعك لمساعدة أصحاب العمل على معرفة مكانك.', edit: 'تعديل الملف', completion: 'الحقول الأساسية', completionHelp: 'يُحسب من الاسم والصورة والنبذة والمدينة والدولة.', fieldsComplete: (count) => `${count} من 5 حقول`,
    overview: 'نبذة مهنية', overviewEmpty: 'أضف نبذة قصيرة تعرّف بخبرتك ونوع العمل الذي تبحث عنه.',
    skills: 'المهارات', skillsIntro: 'المهارات التي أضفتها إلى ملفك.', skillLoading: 'جارٍ تحميل مهاراتك…', skillsEmpty: 'لم تضف مهارات بعد. أضف المهارات التي تريد إبرازها لأصحاب العمل.', skillsError: 'تعذر تحميل مهاراتك.', selfReported: 'بتقييمك الشخصي', proficiency: { beginner: 'مبتدئ', intermediate: 'متوسط', advanced: 'متقدم', expert: 'خبير' },
    manageSkills: 'إدارة المهارات', privacyTitle: 'خصوصية الملف', privacyText: 'هذه مساحة عمل تتطلب تسجيل الدخول. لا يُعرض البريد الإلكتروني أو رقم الهاتف ضمن الملف هنا.',
    workspaceTitle: 'مساحة المسار المهني', learning: 'دوراتي', jobs: 'استكشف الوظائف', projects: 'حالة المشاريع', projectsNote: 'إضافة المشاريع غير مفعّلة في هذه المساحة حاليًا.', open: 'فتح',
    photoHint: 'استخدم رابط صورة موثوقًا. تتحدث المعاينة أثناء التعديل.', profileError: 'تعذر تحميل الملف الشخصي.',
  },
}

function ProfileAvatar({ src, initial, large = false }) {
  const [failed, setFailed] = useState(false)
  return (
    <div className={`profile-avatar-preview${large ? ' profile-avatar-large' : ''}`} aria-hidden="true">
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
  const [profile, setProfile] = useState(emptyProfile)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [profileState, setProfileState] = useState('loading')
  const [profileUserId, setProfileUserId] = useState(null)
  const [skills, setSkills] = useState([])
  const [skillsState, setSkillsState] = useState('loading')
  const [skillsError, setSkillsError] = useState('')
  const avatarUrl = safeAvatarUrl(profile.avatar_url)
  const avatarInitial = Array.from(profile.display_name.trim() || '?')[0]?.toLocaleUpperCase() || '?'
  const location = [profile.city, profile.country].filter(Boolean).join(', ')
  const completionCount = [profile.display_name, profile.avatar_url, profile.bio, profile.city, profile.country].filter((value) => String(value || '').trim()).length
  const completionPercent = Math.round(completionCount / 5 * 100)
  const loading = profileState === 'loading' || profileUserId !== user?.id

  useEffect(() => {
    let active = true
    if (!user?.id) return () => { active = false }

    loadOwnProfile(getOwnProfile).then((data) => {
      if (!active) return
      setProfileUserId(user.id)
      setProfileState(data ? 'ready' : 'missing')
      if (data) setProfile({ ...emptyProfile, ...data, avatar_url: data.avatar_url || '', bio: data.bio || '', country: data.country || '', city: data.city || '' })
      setError('')
    }).catch((err) => {
      if (!active) return
      if (err.code === 'AUTH_REQUIRED') window.location.replace(`/login?authRequired=1&returnTo=${encodeURIComponent('/profile')}`)
      setProfileUserId(user.id)
      setProfileState('error')
      setError(err.code === 'PROFILE_LOAD_TIMEOUT' ? (isArabic ? 'استغرق تحميل الملف وقتًا طويلًا. حاول مرة أخرى.' : err.message) : err.message || t.error)
    })
    return () => { active = false }
  }, [user?.id, t.error, isArabic])

  useEffect(() => {
    let active = true
    async function loadSkills() {
      try {
        const options = await getSkillOptions()
        const ownSkills = await getOwnSkills(options)
        if (active) {
          setSkills(ownSkills)
          setSkillsState('ready')
          setSkillsError('')
        }
      } catch (err) {
        if (!active) return
        if (err.code === 'AUTH_REQUIRED') window.location.replace(`/login?authRequired=1&returnTo=${encodeURIComponent('/profile')}`)
        setSkillsState('error')
        setSkillsError(t.skillsError)
      }
    }
    loadSkills()
    return () => { active = false }
  }, [user.id, t.skillsError])

  async function retryProfileLoad() {
    setProfileState('loading')
    setError('')
    setNotice('')
    try {
      const data = await loadOwnProfile(getOwnProfile)
      setProfileState(data ? 'ready' : 'missing')
      if (data) setProfile({ ...emptyProfile, ...data, avatar_url: data.avatar_url || '', bio: data.bio || '', country: data.country || '', city: data.city || '' })
    } catch (err) {
      if (err.code === 'AUTH_REQUIRED') window.location.replace(`/login?authRequired=1&returnTo=${encodeURIComponent('/profile')}`)
      setProfileUserId(user.id)
      setProfileState('error')
      setError(err.code === 'PROFILE_LOAD_TIMEOUT' ? (isArabic ? 'استغرق تحميل الملف وقتًا طويلًا. حاول مرة أخرى.' : err.message) : err.message || t.error)
    }
  }

  async function retrySkillsLoad() {
    setSkillsState('loading')
    setSkillsError('')
    try {
      const options = await getSkillOptions()
      setSkills(await getOwnSkills(options))
      setSkillsState('ready')
    } catch (err) {
      if (err.code === 'AUTH_REQUIRED') window.location.replace(`/login?authRequired=1&returnTo=${encodeURIComponent('/profile')}`)
      setSkillsState('error')
      setSkillsError(t.skillsError)
    }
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
    <UserWorkspace>
      <main className="account-page profile-page" dir={isArabic ? 'rtl' : 'ltr'}>
        <header className="listing-heading profile-page-heading"><div><span className="section-kicker">NEXORA / PROFILE</span><h1>{t.title}</h1><p>{t.intro}</p></div></header>
        {loading ? <div role="status" className="profile-state-panel"><span className="profile-state-orbit" aria-hidden="true" /><span>{t.loading}</span></div> : profileState === 'error' ? (
          <div className="profile-state-panel profile-state-error"><p className="form-error" role="alert">{error || t.error}</p><button className="secondary-button" type="button" onClick={retryProfileLoad}>{t.retry}</button></div>
        ) : (
          <>
            <section className="profile-identity-banner" aria-labelledby="profile-display-name">
              <img className="profile-banner-orbit" src={careerOrbitIllustration} alt="" aria-hidden="true" />
              <div className="profile-identity-content">
                <ProfileAvatar key={avatarUrl} src={avatarUrl} initial={avatarInitial} large />
                <div className="profile-identity-copy">
                  <span className="profile-identity-kicker">{isArabic ? 'هويتك المهنية' : 'PROFESSIONAL IDENTITY'}</span>
                  <h2 id="profile-display-name">{profile.display_name || t.unnamed}</h2>
                  <p>{location || t.noLocation}</p>
                  {profile.bio && <span className="profile-identity-bio">{profile.bio}</span>}
                </div>
              </div>
              <div className="profile-banner-actions">
                <a className="primary-button" href="#profile-editor">{t.edit}<span aria-hidden="true">{isArabic ? '←' : '→'}</span></a>
              </div>
              <div className="profile-completion-card">
                <div className="profile-completion-heading"><span>{t.completion}</span><strong>{completionPercent}%</strong></div>
                <div className="profile-completion-track" role="progressbar" aria-label={t.completion} aria-valuemin="0" aria-valuemax="100" aria-valuenow={completionPercent}><span style={{ inlineSize: `${completionPercent}%` }} /></div>
                <div className="profile-completion-footer"><span>{t.fieldsComplete(completionCount)}</span><span>{t.completionHelp}</span></div>
              </div>
            </section>

            <div className="profile-content-grid">
              <div className="profile-main-column">
                <section className="profile-overview-card" aria-labelledby="profile-overview-title">
                  <div className="profile-section-heading"><span className="profile-section-icon" aria-hidden="true">✦</span><div><p className="section-kicker">NEXORA / ABOUT</p><h2 id="profile-overview-title">{t.overview}</h2></div></div>
                  {profile.bio ? <p className="profile-overview-copy">{profile.bio}</p> : <p className="profile-overview-empty">{t.overviewEmpty}</p>}
                </section>

                <section className="profile-editor-card" id="profile-editor" aria-labelledby="profile-editor-title">
                  <div className="profile-section-heading"><span className="profile-section-icon" aria-hidden="true">⌘</span><div><p className="section-kicker">NEXORA / SETTINGS</p><h2 id="profile-editor-title">{t.edit}</h2></div></div>
                  <form className="account-form profile-edit-form" onSubmit={handleSubmit}>
                    {error && <p className="form-error" role="alert">{error}</p>}
                    {profileState === 'missing' && <p className="auth-notice" role="status">{isArabic ? 'لا يظهر صف لملفك حاليًا. أكمل النموذج لإنشائه.' : copy.en.missing}</p>}
                    {notice && <p className="form-success" role="status">{notice}</p>}
                    <label><span>{t.name}</span><input required maxLength={100} value={profile.display_name} onChange={(event) => update('display_name', event.target.value)} /></label>
                    <label><span>{t.bio}</span><textarea rows="4" maxLength={2000} value={profile.bio} onChange={(event) => update('bio', event.target.value)} /></label>
                    <div className="account-form-row">
                      <label><span>{t.city}</span><input maxLength={100} value={profile.city} onChange={(event) => update('city', event.target.value)} /></label>
                      <label><span>{t.country}</span><input maxLength={100} value={profile.country} onChange={(event) => update('country', event.target.value)} /></label>
                    </div>
                    <label className="profile-avatar-url-field"><span>{t.avatar}</span><input type="url" maxLength={2048} value={profile.avatar_url} onChange={(event) => update('avatar_url', event.target.value)} /><small>{t.photoHint}</small></label>
                    <label><span>{t.language}</span><select value={profile.preferred_language} onChange={(event) => update('preferred_language', event.target.value)}><option value="en">{t.en}</option><option value="ar">{t.ar}</option></select></label>
                    <button className="primary-button" type="submit" disabled={saving || !['ready', 'missing'].includes(profileState)}>{saving ? t.saving : t.save}</button>
                  </form>
                </section>
              </div>

              <aside className="profile-side-column">
                <section className="profile-skills-card" aria-labelledby="profile-skills-title">
                  <div className="profile-section-heading"><span className="profile-section-icon profile-skills-icon" aria-hidden="true">✳</span><div><p className="section-kicker">NEXORA / SKILLS</p><h2 id="profile-skills-title">{t.skills}</h2></div></div>
                  <p className="profile-card-intro">{t.skillsIntro}</p>
                  {skillsState === 'loading' && <p className="profile-inline-state" role="status">{t.skillLoading}</p>}
                  {skillsState === 'error' && <div className="profile-inline-error"><p role="alert">{skillsError}</p><button className="secondary-button" type="button" onClick={retrySkillsLoad}>{t.retry}</button></div>}
                  {skillsState === 'ready' && skills.length === 0 && <p className="profile-inline-empty">{t.skillsEmpty}</p>}
                  {skillsState === 'ready' && skills.length > 0 && <div className="profile-skill-list">{skills.map((item) => <div className="profile-skill-chip" key={item.skill_id}><strong>{item.skill?.name || '—'}</strong>{item.skill?.category && <small>{item.skill.category}</small>}<span>{t.proficiency[item.proficiency] || item.proficiency}</span></div>)}</div>}
                  <a className="profile-secondary-link" href="/skills">{t.manageSkills}<span aria-hidden="true">{isArabic ? '←' : '→'}</span></a>
                </section>

                <section className="profile-privacy-card" aria-labelledby="profile-privacy-title">
                  <span className="profile-privacy-mark" aria-hidden="true">◈</span><div><h2 id="profile-privacy-title">{t.privacyTitle}</h2><p>{t.privacyText}</p></div>
                </section>

                <section className="profile-workspace-card" aria-labelledby="profile-workspace-title">
                  <div className="profile-section-heading"><span className="profile-section-icon" aria-hidden="true">⌁</span><div><p className="section-kicker">NEXORA / NEXT STEPS</p><h2 id="profile-workspace-title">{t.workspaceTitle}</h2></div></div>
                  <a href="/my-learning"><span className="profile-resource-icon" aria-hidden="true">▤</span><span>{t.learning}</span><b aria-hidden="true">{isArabic ? '←' : '→'}</b></a>
                  <a href="/jobs"><span className="profile-resource-icon" aria-hidden="true">⌕</span><span>{t.jobs}</span><b aria-hidden="true">{isArabic ? '←' : '→'}</b></a>
                  <div className="profile-portfolio-note"><span>{t.projects}</span><p>{t.projectsNote}</p></div>
                </section>
              </aside>
            </div>
          </>
        )}
      </main>
    </UserWorkspace>
  )
}

export default Profile
