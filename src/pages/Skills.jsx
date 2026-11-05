import { useEffect, useMemo, useState } from 'react'
import Navbar from '../components/Navbar'
import { useAuth } from '../context/auth-context'
import { useLanguage } from '../context/language-context'
import { addOwnSkill, getOwnSkills, getSkillOptions, removeOwnSkill, updateOwnSkill } from '../services/skills'

const proficiency = ['beginner', 'intermediate', 'advanced', 'expert']
const copy = {
  en: { title: 'Your skills', intro: 'Add skills you have and choose your self-assessed proficiency.', choose: 'Choose a skill', proficiency: 'Proficiency', selfReported: 'Self-reported', remove: 'Remove', add: 'Add skill', loading: 'Loading skills…', empty: 'No skills added yet.', none: 'No additional skills available.', error: 'Skills could not be loaded.', saving: 'Saving…' },
  ar: { title: 'مهاراتك', intro: 'أضف مهاراتك وحدد مستوى إتقانك الذاتي.', choose: 'اختر مهارة', proficiency: 'مستوى الإتقان', selfReported: 'مُدخلة ذاتيًا', remove: 'إزالة', add: 'إضافة المهارة', loading: 'جارٍ تحميل المهارات…', empty: 'لم تتم إضافة مهارات بعد.', none: 'لا توجد مهارات إضافية متاحة.', error: 'تعذر تحميل المهارات.', saving: 'جارٍ الحفظ…' },
}

function Skills() {
  const { user } = useAuth()
  const { language, isArabic } = useLanguage()
  const t = copy[language]
  const retryText = isArabic ? 'إعادة التحميل' : 'Retry loading'
  const loadErrorText = isArabic ? 'تعذر تحميل كتالوج المهارات أو مهاراتك. لم يتم حفظ أي تغيير.' : 'Could not load the skill catalog or your skills. No changes were saved.'
  const levelLabels = isArabic
    ? { beginner: 'مبتدئ', intermediate: 'متوسط', advanced: 'متقدم', expert: 'خبير' }
    : { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced', expert: 'Expert' }
  const [options, setOptions] = useState([])
  const [owned, setOwned] = useState([])
  const [selectedId, setSelectedId] = useState('')
  const [newLevel, setNewLevel] = useState('beginner')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [loaded, setLoaded] = useState(false)

  async function loadSkills() {
    setLoading(true)
    setLoadError('')
    setActionError('')
    setLoaded(false)
    try {
      const available = await getSkillOptions()
      const mine = await getOwnSkills(available)
      setOptions(available)
      setOwned(mine)
      setSelectedId(available.find((item) => !mine.some((skill) => String(skill.skill_id) === String(item.id)))?.id?.toString() ?? '')
      setLoaded(true)
    } catch (err) {
      if (err.code === 'AUTH_REQUIRED') window.location.replace(`/login?authRequired=1&returnTo=${encodeURIComponent('/skills')}`)
      setLoadError(err.message || loadErrorText)
    } finally { setLoading(false) }
  }

  useEffect(() => {
    let active = true
    getSkillOptions().then((available) => getOwnSkills(available).then((mine) => [available, mine])).then(([available, mine]) => {
      if (!active) return
      setOptions(available)
      setOwned(mine)
      setSelectedId(available.find((item) => !mine.some((skill) => String(skill.skill_id) === String(item.id)))?.id?.toString() ?? '')
      setLoaded(true)
    }).catch((err) => {
      if (!active) return
      if (err.code === 'AUTH_REQUIRED') window.location.replace(`/login?authRequired=1&returnTo=${encodeURIComponent('/skills')}`)
      setLoadError(err.message || loadErrorText)
    }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [user.id, loadErrorText])

  const availableOptions = useMemo(() => options.filter((item) => !owned.some((skill) => String(skill.skill_id) === String(item.id))), [options, owned])

  async function handleAdd(event) {
    event.preventDefault()
    if (!loaded || loading || !selectedId) return
    setSaving(true); setActionError('')
    try { await addOwnSkill(selectedId, newLevel); await loadSkills() } catch (err) {
      if (err.code === 'AUTH_REQUIRED') window.location.replace(`/login?authRequired=1&returnTo=${encodeURIComponent('/skills')}`)
      setActionError(err.message || t.error)
    } finally { setSaving(false) }
  }

  async function handleLevelChange(skillId, level) {
    if (!loaded || loading) return
    setSaving(true); setActionError('')
    try { await updateOwnSkill(skillId, level); await loadSkills() } catch (err) {
      if (err.code === 'AUTH_REQUIRED') window.location.replace(`/login?authRequired=1&returnTo=${encodeURIComponent('/skills')}`)
      setActionError(err.message || t.error)
    } finally { setSaving(false) }
  }

  async function handleRemove(skillId) {
    if (!loaded || loading) return
    setSaving(true); setActionError('')
    try { await removeOwnSkill(skillId); await loadSkills() } catch (err) {
      if (err.code === 'AUTH_REQUIRED') window.location.replace(`/login?authRequired=1&returnTo=${encodeURIComponent('/skills')}`)
      setActionError(err.message || t.error)
    } finally { setSaving(false) }
  }

  return (
    <div className="site-shell" dir={isArabic ? 'rtl' : 'ltr'}>
      <Navbar />
      <main className="account-page">
        <header className="listing-heading"><span className="section-kicker">NEXORA / SKILLS</span><h1>{t.title}</h1><p>{t.intro}</p></header>
        {actionError && <p className="form-error" role="alert">{actionError}</p>}
        {loading ? <p className="listing-empty" role="status">{t.loading}</p> : loadError ? <div className="account-form"><p className="form-error" role="alert">{loadError}</p><button className="secondary-button" type="button" onClick={loadSkills}>{retryText}</button></div> : loaded && <>
          <form className="skill-add-form" onSubmit={handleAdd}>
            <label><span>{t.choose}</span><select value={selectedId} onChange={(event) => setSelectedId(event.target.value)} disabled={!availableOptions.length || saving}><option value="">{availableOptions.length ? t.choose : t.none}</option>{availableOptions.map((skill) => <option key={skill.id} value={skill.id}>{skill.name}{skill.category ? ` · ${skill.category}` : ''}</option>)}</select></label>
            <label><span>{t.proficiency}</span><select value={newLevel} onChange={(event) => setNewLevel(event.target.value)}>{proficiency.map((level) => <option key={level} value={level}>{levelLabels[level]}</option>)}</select></label>
            <button className="primary-button" type="submit" disabled={!selectedId || saving}>{saving ? t.saving : t.add}</button>
          </form>
          {owned.length === 0 ? <p className="listing-empty">{t.empty}</p> : <div className="skill-list">{owned.map((item) => <article className="skill-card" key={item.skill_id}>
            <div><h2>{item.skill?.name || `Skill ${item.skill_id}`}</h2><span className="skill-badge">{t.selfReported}</span></div>
            <label><span>{t.proficiency}</span><select value={item.proficiency} disabled={saving || !loaded || Boolean(loadError)} onChange={(event) => handleLevelChange(item.skill_id, event.target.value)}>{proficiency.map((level) => <option key={level} value={level}>{levelLabels[level]}</option>)}</select></label>
            <button className="secondary-button" type="button" disabled={saving} onClick={() => handleRemove(item.skill_id)}>{t.remove}</button>
          </article>)}</div>}
        </>}
      </main>
    </div>
  )
}

export default Skills
