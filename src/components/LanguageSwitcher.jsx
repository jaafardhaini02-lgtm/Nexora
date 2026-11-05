import { useLanguage } from '../context/language-context'

function LanguageSwitcher() {
  const { language, setLanguage } = useLanguage()
  const nextLanguage = language === 'ar' ? 'en' : 'ar'

  return (
    <button
      className="utility-button"
      type="button"
      onClick={() => setLanguage(nextLanguage)}
      aria-label={language === 'ar' ? 'Switch language to English' : 'تغيير اللغة إلى العربية'}
    >
      {language === 'ar' ? 'English' : 'العربية'}
    </button>
  )
}

export default LanguageSwitcher
