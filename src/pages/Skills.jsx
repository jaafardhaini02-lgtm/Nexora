import { useEffect, useMemo, useState } from 'react'
import UserWorkspace from '../components/UserWorkspace'
import { useAuth } from '../context/auth-context'
import { useLanguage } from '../context/language-context'
import { addOwnSkill, getOwnSkills, getSkillOptions, removeOwnSkill, updateOwnSkill } from '../services/skills'
import { filterSkillOptions, groupSkillOptions } from '../utils/skillCatalog'

const proficiency = ['beginner', 'intermediate', 'advanced', 'expert']
const copy = {
  en: { title: 'Your skills', intro: 'Add skills you have and choose your self-assessed proficiency.', choose: 'Choose a skill', search: 'Search the skill catalog', searchPlaceholder: 'Type a skill or category…', catalogOnly: 'Skills can be added from the available catalog.', proficiency: 'Proficiency', selfReported: 'Self-reported', unavailableSkill: 'Skill no longer available', remove: 'Remove', add: 'Add skill', loading: 'Loading skills…', empty: 'No skills added yet.', none: 'No additional skills available.', noMatches: 'No catalog skills match this search.', other: 'Other', error: 'Skills could not be loaded.', saving: 'Saving…' },
  ar: { title: 'مهاراتك', intro: 'أضف مهاراتك وحدد مستوى إتقانك الذاتي.', choose: 'اختر مهارة', search: 'ابحث في كتالوج المهارات', searchPlaceholder: 'اكتب اسم مهارة أو تصنيف…', catalogOnly: 'يمكن إضافة المهارات المتاحة في الكتالوج فقط.', proficiency: 'مستوى الإتقان', selfReported: 'مُدخلة ذاتيًا', unavailableSkill: 'المهارة لم تعد متاحة', remove: 'إزالة', add: 'إضافة المهارة', loading: 'جارٍ تحميل المهارات…', empty: 'لم تتم إضافة مهارات بعد.', none: 'لا توجد مهارات إضافية متاحة.', noMatches: 'لا توجد مهارات في الكتالوج تطابق البحث.', other: 'أخرى', error: 'تعذر تحميل المهارات.', saving: 'جارٍ الحفظ…' },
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
  const [skillSearch, setSkillSearch] = useState('')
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
  const filteredOptions = useMemo(() => filterSkillOptions(availableOptions, skillSearch, language), [availableOptions, language, skillSearch])
  const groupedOptions = useMemo(() => groupSkillOptions(filteredOptions, t.other), [filteredOptions, t.other])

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
    <UserWorkspace>
      <main className="account-page skills-page" dir={isArabic ? 'rtl' : 'ltr'}>
        <header className="listing-heading"><span className="section-kicker">NEXORA / SKILLS</span><h1>{t.title}</h1><p>{t.intro}</p></header>
        {actionError && <p className="form-error" role="alert">{actionError}</p>}
        {loading ? <p className="listing-empty" role="status">{t.loading}</p> : loadError ? <div className="account-form"><p className="form-error" role="alert">{loadError}</p><button className="secondary-button" type="button" onClick={loadSkills}>{retryText}</button></div> : loaded && <>
          <form className="skill-add-form" onSubmit={handleAdd}>
            <label className="skill-catalog-picker"><span>{t.search}</span><input type="search" value={skillSearch} onChange={(event) => { setSkillSearch(event.target.value); setSelectedId('') }} placeholder={t.searchPlaceholder} disabled={!availableOptions.length || saving} /><small>{t.catalogOnly}</small></label>
            <label><span>{t.choose}</span><select value={selectedId} onChange={(event) => setSelectedId(event.target.value)} disabled={!availableOptions.length || saving}><option value="">{!availableOptions.length ? t.none : filteredOptions.length ? t.choose : t.noMatches}</option>{groupedOptions.map(([category, items]) => <optgroup label={category} key={category}>{items.map((skill) => <option key={skill.id} value={skill.id}>{skill.name}</option>)}</optgroup>)}</select></label>
            <label><span>{t.proficiency}</span><select value={newLevel} onChange={(event) => setNewLevel(event.target.value)}>{proficiency.map((level) => <option key={level} value={level}>{levelLabels[level]}</option>)}</select></label>
            <button className="primary-button" type="submit" disabled={!selectedId || saving}>{saving ? t.saving : t.add}</button>
          </form>
          {owned.length === 0 ? <p className="listing-empty">{t.empty}</p> : <div className="skill-list">{owned.map((item) => <article className="skill-card" key={item.skill_id}>
            <div><h2>{item.skill?.name || t.unavailableSkill}</h2><span className="skill-badge">{t.selfReported}</span></div>
            <label><span>{t.proficiency}</span><select value={item.proficiency} disabled={saving || !loaded || Boolean(loadError)} onChange={(event) => handleLevelChange(item.skill_id, event.target.value)}>{proficiency.map((level) => <option key={level} value={level}>{levelLabels[level]}</option>)}</select></label>
            <button className="secondary-button" type="button" disabled={saving} onClick={() => handleRemove(item.skill_id)}>{t.remove}</button>
          </article>)}</div>}
        </>}
      </main>
    </UserWorkspace>
  )
}

export default Skills
