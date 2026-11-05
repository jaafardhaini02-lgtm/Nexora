import { useAuth } from '../context/auth-context'

function SaveJobButton({ jobId, saved, busy = false, checking = false, onToggle, language = 'en' }) {
  const { user, loading } = useAuth()
  const isArabic = language === 'ar'
  const label = saved
    ? (isArabic ? 'إزالة من المحفوظة' : 'Remove saved job')
    : (isArabic ? 'حفظ الوظيفة' : 'Save job')

  function handleClick() {
    if (!user) {
      const returnTo = `${window.location.pathname}${window.location.search}`
      window.location.assign(`/login?authRequired=1&returnTo=${encodeURIComponent(returnTo)}`)
      return
    }
    onToggle(jobId)
  }

  return (
    <button
      className={`secondary-button save-job-button${saved ? ' is-saved' : ''}`}
      type="button"
      aria-pressed={saved}
      aria-label={label}
      disabled={loading || busy || checking}
      onClick={handleClick}
    >
      {busy ? (isArabic ? 'جارٍ الحفظ…' : 'Saving…') : label}
    </button>
  )
}

export default SaveJobButton
