import { createContext, useContext, useState, useEffect } from 'react'

export const THEMES = [
  {
    id: 'oscuro',
    label: 'Oscuro',
    description: 'Centro de control',
    preview: ['#070a10', '#f59e0b', '#0d1117'],
  },
  {
    id: 'claro',
    label: 'Claro',
    description: 'Modo diurno',
    preview: ['#f8fafc', '#d97706', '#ffffff'],
  },
  {
    id: 'transmetro',
    label: 'Transmetro GT',
    description: 'Municipalidad de Guatemala',
    preview: ['#02134a', '#E31837', '#071d6b'],
  },
]

const ThemeContext = createContext(null)

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(() => {
    return localStorage.getItem('tm_theme') || 'oscuro'
  })

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    localStorage.setItem('tm_theme', theme)
  }, [theme])

  // Aplicar en el primer render (antes de que React hidrate)
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
  }, []) // eslint-disable-line

  const setTheme = (id) => {
    if (THEMES.find(t => t.id === id)) setThemeState(id)
  }

  return (
    <ThemeContext.Provider value={{ theme, setTheme, themes: THEMES }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme debe usarse dentro de ThemeProvider')
  return ctx
}
