import { useState, useRef, useEffect } from 'react'
import { useTheme } from '../context/ThemeContext'

// Iconos SVG compactos por tema
const ThemeIcon = ({ id, size = 14 }) => {
  if (id === 'oscuro') return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
    </svg>
  )
  if (id === 'claro') return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
      <circle cx="12" cy="12" r="5" />
      <path strokeLinecap="round" d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
    </svg>
  )
  if (id === 'transmetro') return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
      <rect x="3" y="11" width="18" height="11" rx="2" />
      <path strokeLinecap="round" d="M7 11V7a5 5 0 0110 0v4" />
      <circle cx="8.5" cy="17" r="1" fill="currentColor" stroke="none" />
      <circle cx="15.5" cy="17" r="1" fill="currentColor" stroke="none" />
    </svg>
  )
  return null
}

// Paleta mini de preview de colores
function ThemePreview({ preview }) {
  return (
    <div className="flex gap-0.5 rounded overflow-hidden flex-shrink-0" style={{ width: 28, height: 16 }}>
      {preview.map((color, i) => (
        <div key={i} style={{ flex: 1, background: color }} />
      ))}
    </div>
  )
}

export default function ThemeToggle() {
  const { theme, setTheme, themes } = useTheme()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  // Cerrar al hacer clic fuera
  useEffect(() => {
    if (!open) return
    const handler = (e) => { if (!ref.current?.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [open])

  const current = themes.find(t => t.id === theme) ?? themes[0]

  return (
    <div ref={ref} className="relative">
      {/* Trigger */}
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center gap-2 px-3 py-2 rounded text-xs transition-all duration-150"
        style={{
          background: open ? 'var(--bg-elevated)' : 'transparent',
          border: '1px solid var(--bg-border)',
          color: 'var(--text-muted)',
        }}
        onMouseEnter={e => { e.currentTarget.style.background = 'var(--bg-elevated)'; e.currentTarget.style.color = 'var(--text-primary)' }}
        onMouseLeave={e => { if (!open) { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--text-muted)' } }}
      >
        <span style={{ color: 'var(--accent)' }}>
          <ThemeIcon id={current.id} size={13} />
        </span>
        <span className="flex-1 text-left font-display uppercase tracking-wider" style={{ fontSize: '0.65rem' }}>
          {current.label}
        </span>
        <svg
          width={10} height={10} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}
          style={{ transform: open ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.15s ease' }}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Dropdown */}
      {open && (
        <div
          className="absolute bottom-full left-0 right-0 mb-1 rounded-lg overflow-hidden animate-fade-up"
          style={{
            background: 'var(--bg-elevated)',
            border: '1px solid var(--bg-border)',
            boxShadow: '0 -4px 20px rgba(0,0,0,0.3)',
            zIndex: 50,
          }}
        >
          {/* Header */}
          <div className="px-3 py-2" style={{ borderBottom: '1px solid var(--bg-border)' }}>
            <p className="font-display text-xs uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
              Tema visual
            </p>
          </div>

          {/* Options */}
          {themes.map(t => {
            const isActive = t.id === theme
            return (
              <button
                key={t.id}
                onClick={() => { setTheme(t.id); setOpen(false) }}
                className="w-full flex items-center gap-3 px-3 py-2.5 text-left transition-colors duration-100"
                style={{
                  background: isActive ? 'var(--accent-dim)' : 'transparent',
                  borderLeft: isActive ? `2px solid var(--accent)` : '2px solid transparent',
                }}
                onMouseEnter={e => { if (!isActive) e.currentTarget.style.background = 'rgba(255,255,255,0.05)' }}
                onMouseLeave={e => { if (!isActive) e.currentTarget.style.background = 'transparent' }}
              >
                {/* Icon */}
                <span style={{ color: isActive ? 'var(--accent)' : 'var(--text-muted)', flexShrink: 0 }}>
                  <ThemeIcon id={t.id} size={14} />
                </span>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <p
                    className="font-display font-semibold uppercase tracking-wide leading-tight"
                    style={{ fontSize: '0.7rem', color: isActive ? 'var(--accent)' : 'var(--text-primary)' }}
                  >
                    {t.label}
                  </p>
                  <p className="font-body" style={{ fontSize: '0.6rem', color: 'var(--text-subtle)' }}>
                    {t.description}
                  </p>
                </div>

                {/* Color preview */}
                <ThemePreview preview={t.preview} />

                {/* Check */}
                {isActive && (
                  <svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} style={{ color: 'var(--accent)', flexShrink: 0 }}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                )}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
