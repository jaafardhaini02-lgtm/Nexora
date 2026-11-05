import { useTheme } from '../context/theme-context'
import { useLanguage } from '../context/language-context'

function ThemeSwitcher() {
  const { theme, toggleTheme } = useTheme()
  const { isArabic } = useLanguage()

  return (
    <button
      className="utility-button"
      type="button"
      onClick={toggleTheme}
      aria-label={isArabic ? (theme === 'dark' ? 'التبديل إلى المظهر الفاتح' : 'التبديل إلى المظهر الداكن') : `Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
      title={isArabic ? (theme === 'dark' ? 'المظهر الفاتح' : 'المظهر الداكن') : `${theme === 'dark' ? 'Light' : 'Dark'} theme`}
    >
      <span aria-hidden="true">{theme === 'dark' ? '☀' : '◐'}</span>
    </button>
  )
}

export default ThemeSwitcher
