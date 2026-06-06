import { NavLink, useNavigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { alertasAPI } from '../services/api'
import { useAuth } from '../context/AuthContext'
import ThemeToggle from './ThemeToggle'

const icons = {
  dashboard: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M4 5a1 1 0 011-1h4a1 1 0 011 1v5a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM14 5a1 1 0 011-1h4a1 1 0 011 1v2a1 1 0 01-1 1h-4a1 1 0 01-1-1V5zM4 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1v-4zM14 13a1 1 0 011-1h4a1 1 0 011 1v6a1 1 0 01-1 1h-4a1 1 0 01-1-1v-6z" />
    </svg>
  ),
  horarios: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  ),
  recorridos: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
    </svg>
  ),
  live: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  ),
  mapa: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
    </svg>
  ),
  lineas: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M13 10V3L4 14h7v7l9-11h-7z" />
    </svg>
  ),
  estaciones: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  ),
  buses: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
    </svg>
  ),
  pilotos: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
    </svg>
  ),
  alertas: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
    </svg>
  ),
  reportes: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
    </svg>
  ),
  usuarios: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
    </svg>
  ),
}

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: 'dashboard' },
  { to: '/mapa', label: 'Mapa de Líneas', icon: 'mapa' },
  { to: '/lineas', label: 'Líneas', icon: 'lineas' },
  { to: '/horarios', label: 'Horarios', icon: 'horarios' },
  { to: '/estaciones', label: 'Estaciones', icon: 'estaciones' },
  { to: '/buses', label: 'Buses', icon: 'buses' },
  { to: '/pilotos', label: 'Pilotos', icon: 'pilotos' },
  { to: '/recorridos', label: 'Recorridos', icon: 'recorridos' },
  { to: '/live', label: 'En Vivo', icon: 'live', isNew: true },
  { to: '/alertas', label: 'Alertas', icon: 'alertas', showBadge: true },
  { to: '/reportes', label: 'Reportes', icon: 'reportes' },
]

const ROL_STYLE = {
  ADMIN:      { background: 'rgba(239,68,68,0.15)',   color: '#f87171' },
  SUPERVISOR: { background: 'rgba(245,158,11,0.15)',  color: '#fbbf24' },
  OPERADOR:   { background: 'rgba(6,182,212,0.15)',   color: '#22d3ee' },
  LECTOR:     { background: 'var(--bg-elevated)',     color: 'var(--text-muted)' },
}

export default function Sidebar() {
  const { user, logout, isAdmin } = useAuth()
  const navigate = useNavigate()
  const [alertCount, setAlertCount] = useState(0)

  useEffect(() => {
    const fetchAlertas = async () => {
      try {
        const res = await alertasAPI.getAll()
        setAlertCount(res.data?.length || 0)
      } catch {
        // Silencioso si el backend no está disponible
      }
    }
    fetchAlertas()
    const interval = setInterval(fetchAlertas, 30000)
    return () => clearInterval(interval)
  }, [])

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <aside
      className="w-56 flex flex-col min-h-screen flex-shrink-0"
      style={{
        background: 'var(--bg-surface)',
        borderRight: '1px solid var(--bg-border)',
      }}
    >
      {/* Logo */}
      <div className="px-4 py-5" style={{ borderBottom: '1px solid var(--bg-border)' }}>
        <div className="flex items-center gap-3">
          <div
            className="w-9 h-9 flex items-center justify-center rounded font-display font-bold text-sm flex-shrink-0"
            style={{ background: 'var(--accent-amber)', color: '#07080a' }}
          >
            TM
          </div>
          <div>
            <p className="font-display font-bold text-sm leading-tight uppercase tracking-wide" style={{ color: 'var(--text-primary)' }}>
              Transmetro
            </p>
            <p className="text-xs font-body" style={{ color: 'var(--text-muted)' }}>
              Centro de Control
            </p>
          </div>
        </div>
      </div>

      {/* Nav label */}
      <div className="px-4 pt-4 pb-1">
        <p className="text-xs font-display font-semibold uppercase tracking-widest" style={{ color: 'var(--text-subtle)' }}>
          Navegación
        </p>
      </div>

      {/* Navegación principal */}
      <nav className="flex-1 px-2 pb-2 space-y-0.5">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className="flex items-center gap-2.5 px-3 py-2 rounded text-sm font-body font-medium transition-all duration-150"
            style={({ isActive }) => ({
              background: isActive ? 'rgba(245,158,11,0.1)' : 'transparent',
              color: isActive ? 'var(--accent-amber)' : 'var(--text-muted)',
              borderLeft: isActive ? '2px solid var(--accent-amber)' : '2px solid transparent',
            })}
          >
            <span className="flex-shrink-0">{icons[item.icon]}</span>
            <span className="flex-1 leading-none">{item.label}</span>
            {item.isNew && (
              <span
                className="font-display font-bold uppercase"
                style={{ background: 'rgba(34,197,94,0.15)', color: '#4ade80', border: '1px solid rgba(34,197,94,0.3)', fontSize: '0.5rem', padding: '1px 5px', borderRadius: '3px', letterSpacing: '0.05em' }}
              >
                NEW
              </span>
            )}
            {item.showBadge && alertCount > 0 && (
              <span
                className="text-xs rounded px-1.5 py-0.5 font-display font-bold tabular-nums"
                style={{ background: 'var(--accent-red)', color: '#fff', fontSize: '0.65rem', lineHeight: '1' }}
              >
                {alertCount > 9 ? '9+' : alertCount}
              </span>
            )}
          </NavLink>
        ))}

        {/* Sección Administración — solo para ADMIN */}
        {isAdmin() && (
          <>
            <div className="px-3 pt-3 pb-1">
              <p className="text-xs font-display font-semibold uppercase tracking-widest" style={{ color: 'var(--text-subtle)' }}>
                Administración
              </p>
            </div>
            <NavLink
              to="/usuarios"
              className="flex items-center gap-2.5 px-3 py-2 rounded text-sm font-body font-medium transition-all duration-150"
              style={({ isActive }) => ({
                background: isActive ? 'rgba(239,68,68,0.1)' : 'transparent',
                color: isActive ? 'var(--accent-red)' : 'var(--text-muted)',
                borderLeft: isActive ? '2px solid var(--accent-red)' : '2px solid transparent',
              })}
            >
              <span className="flex-shrink-0">{icons.usuarios}</span>
              <span className="flex-1 leading-none">Usuarios</span>
            </NavLink>
          </>
        )}
      </nav>

      {/* User info + logout */}
      <div className="px-3 pb-3 space-y-2" style={{ borderTop: '1px solid var(--bg-border)', paddingTop: '0.75rem' }}>
        {/* Theme toggle */}
        <ThemeToggle />
        {/* Current user */}
        <div
          className="rounded-lg px-3 py-2.5 mb-2"
          style={{ background: 'var(--bg-base)', border: '1px solid var(--bg-border)' }}
        >
          <div className="flex items-center gap-2 mb-1">
            <div
              className="w-6 h-6 rounded-full flex items-center justify-center font-display font-bold text-xs flex-shrink-0"
              style={{ background: 'var(--bg-border)', color: 'var(--text-muted)' }}
            >
              {user?.nombre?.charAt(0)?.toUpperCase() ?? '?'}
            </div>
            <p className="font-body text-xs font-medium truncate flex-1" style={{ color: 'var(--text-primary)' }}>
              {user?.nombre}
            </p>
          </div>
          <div className="flex items-center justify-between">
            <span
              className="inline-block font-display font-bold uppercase rounded px-1.5 py-0.5"
              style={{ ...ROL_STYLE[user?.rol] ?? ROL_STYLE.LECTOR, fontSize: '0.55rem', letterSpacing: '0.08em' }}
            >
              {user?.rol}
            </span>
            <span className="live-dot" style={{ width: '6px', height: '6px' }} />
          </div>
        </div>

        {/* Logout */}
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-2 px-3 py-2 rounded text-xs font-display font-medium uppercase tracking-wide transition-all duration-150"
          style={{ color: 'var(--text-muted)', border: '1px solid var(--bg-border)' }}
          onMouseEnter={e => { e.currentTarget.style.color = 'var(--accent-red)'; e.currentTarget.style.borderColor = 'rgba(239,68,68,0.3)'; e.currentTarget.style.background = 'rgba(239,68,68,0.05)' }}
          onMouseLeave={e => { e.currentTarget.style.color = 'var(--text-muted)'; e.currentTarget.style.borderColor = 'var(--bg-border)'; e.currentTarget.style.background = 'transparent' }}
        >
          <svg className="w-3.5 h-3.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
          </svg>
          Cerrar sesión
        </button>
      </div>
    </aside>
  )
}
