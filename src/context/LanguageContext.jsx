import { useEffect, useMemo, useState } from 'react'
import { LanguageContext } from './language-context'

function readLanguage() {
  try {
    return localStorage.getItem('nexora-language') === 'ar' ? 'ar' : 'en'
  } catch {
    return 'en'
  }
}

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(readLanguage)

  useEffect(() => {
    document.documentElement.lang = language
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr'
    try {
      localStorage.setItem('nexora-language', language)
    } catch {
      // Keep the language usable in memory if browser storage is disabled.
    }
  }, [language])

  const value = useMemo(() => ({
    language,
    setLanguage,
    isArabic: language === 'ar',
  }), [language])

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

