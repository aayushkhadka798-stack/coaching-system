import { useEffect, useState } from 'react'

export function useThemePreference() {
  const [preference, setPreference] = useState(() => window.localStorage.getItem('tuition-hub-theme') || 'system')
  const [resolvedTheme, setResolvedTheme] = useState('light')

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const update = () => {
      setResolvedTheme(preference === 'system' ? (media.matches ? 'dark' : 'light') : preference)
    }
    update()
    media.addEventListener?.('change', update)
    return () => media.removeEventListener?.('change', update)
  }, [preference])

  const changeTheme = (next) => {
    setPreference(next)
    window.localStorage.setItem('tuition-hub-theme', next)
  }

  return { preference, resolvedTheme, changeTheme }
}
