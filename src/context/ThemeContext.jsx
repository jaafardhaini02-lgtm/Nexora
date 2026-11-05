import { useEffect, useMemo, useState } from 'react'
import { ThemeContext } from './theme-context'
const themePreferenceKey = 'nexora-theme'

function systemTheme() {
  return window.matchMedia?.('(prefers-color-scheme: dark)')?.matches ? 'dark' : 'light'
}

function readTheme() {
  try {
    const saved = localStorage.getItem(themePreferenceKey)
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    // Fall through to the operating system preference.
  }
  return systemTheme()
}

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(readTheme)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try {
      if (!localStorage.getItem(themePreferenceKey)) {
        const media = window.matchMedia('(prefers-color-scheme: dark)')
        const updateFromSystem = (event) => {
          if (!localStorage.getItem(themePreferenceKey)) setTheme(event.matches ? 'dark' : 'light')
        }
        media.addEventListener?.('change', updateFromSystem)
        return () => media.removeEventListener?.('change', updateFromSystem)
      }
      localStorage.setItem(themePreferenceKey, theme)
    } catch {
      // Theme still applies for this session if browser storage is disabled.
    }
    return undefined
  }, [theme])

  const value = useMemo(() => ({
    theme,
    setTheme: (nextTheme) => {
      setTheme(nextTheme)
      try {
        localStorage.setItem(themePreferenceKey, nextTheme)
      } catch {
        // The choice remains active in memory.
      }
    },
    toggleTheme: () => {
      const nextTheme = theme === 'dark' ? 'light' : 'dark'
      setTheme(nextTheme)
      try {
        localStorage.setItem(themePreferenceKey, nextTheme)
      } catch {
        // The choice remains active in memory.
      }
    },
  }), [theme])

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

