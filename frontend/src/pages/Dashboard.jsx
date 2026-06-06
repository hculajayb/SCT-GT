import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import StatCard from '../components/StatCard'
import LoadingSpinner from '../components/LoadingSpinner'
import { lineasAPI, busesAPI, alertasAPI, estacionesAPI } from '../services/api'

export default function Dashboard() {
  const [stats, setStats] = useState(null)
  const [alertas, setAlertas] = useState([])
  const [lineas, setLineas] = useState([])
  const [loading, setLoading] = useState(true)

  const fetchData = async () => {
    try {
      const [lineasRes, busesRes, alertasRes, estacionesRes] = await Promise.all([
        lineasAPI.getAll(),
        busesAPI.getAll(),
        alertasAPI.getAll(),
        estacionesAPI.getAll(),
      ])
      setLineas(lineasRes.data)
      setAlertas(alertasRes.data)
      setStats({
        totalLineas: lineasRes.data.length,
        totalBuses: busesRes.data.length,
        busesActivos: busesRes.data.filter(b => b.estado === 'ACTIVO').length,
        totalEstaciones: estacionesRes.data.length,
        alertasActivas: alertasRes.data.length,
      })
    } catch (err) {
      console.error('Error cargando dashboard:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
    const interval = setInterval(async () => {
      try {
        const res = await alertasAPI.getAll()
        setAlertas(res.data)
        setStats(prev => prev ? { ...prev, alertasActivas: res.data.length } : prev)
      } catch {}
    }, 30000)
    return () => clearInterval(interval)
  }, [])

  if (loading) return <LoadingSpinner text="Cargando dashboard..." />

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <p className="font-display font-semibold uppercase tracking-widest text-xs mb-1" style={{ color: 'var(--accent-amber)' }}>
            Centro de Control
          </p>
          <h1 className="page-title">
            Transmetro <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>/ Dashboard</span>
          </h1>
        </div>
        <div className="flex items-center gap-2 pb-1">
          <span className="live-dot" />
          <span className="font-display text-xs uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
            En vivo · cada 30s
          </span>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard title="Líneas Activas" value={stats?.totalLineas} icon="⚡" color="blue" subtitle="Red Transmetro GT" />
        <StatCard title="Buses en Sistema" value={stats?.totalBuses} icon="🚌" color="teal" subtitle={`${stats?.busesActivos} activos ahora`} />
        <StatCard title="Estaciones" value={stats?.totalEstaciones} icon="📍" color="yellow" subtitle="Ciudad de Guatemala" />
        <StatCard title="Alertas Activas" value={stats?.alertasActivas} icon="⚠" color={stats?.alertasActivas > 0 ? 'red' : 'green'} subtitle={stats?.alertasActivas > 0 ? 'Requieren atención' : 'Sistema normal'} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Alertas recientes */}
        <div
          className="rounded-lg overflow-hidden"
          style={{ background: 'var(--bg-surface)', border: '1px solid var(--bg-border)' }}
        >
          <div
            className="flex items-center justify-between px-5 py-3"
            style={{ borderBottom: '1px solid var(--bg-border)' }}
          >
            <p className="font-display font-semibold uppercase tracking-widest text-xs" style={{ color: 'var(--text-muted)' }}>
              Alertas Recientes
            </p>
            <Link
              to="/alertas"
              className="font-display text-xs uppercase tracking-widest transition-colors"
              style={{ color: 'var(--accent-amber)' }}
            >
              Ver todas →
            </Link>
          </div>
          <div className="p-3">
            {alertas.length === 0 ? (
              <div className="py-8 text-center">
                <p className="font-display text-xs uppercase tracking-widest" style={{ color: 'var(--accent-green)' }}>
                  ✓ Sin alertas activas
                </p>
                <p className="font-body text-xs mt-1" style={{ color: 'var(--text-subtle)' }}>
                  El sistema opera con normalidad
                </p>
              </div>
            ) : (
              <div className="space-y-1.5">
                {alertas.slice(0, 5).map(alerta => {
                  const isRed = alerta.tipo === 'SOBRECAPACIDAD'
                  return (
                    <div
                      key={alerta.id}
                      className="flex items-start gap-3 px-3 py-2.5 rounded"
                      style={{
                        background: isRed ? 'rgba(239,68,68,0.07)' : 'rgba(245,158,11,0.07)',
                        borderLeft: `2px solid ${isRed ? 'var(--accent-red)' : 'var(--accent-amber)'}`,
                      }}
                    >
                      <div className="flex-1 min-w-0">
                        <p
                          className="font-body text-sm truncate"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {alerta.mensaje}
                        </p>
                        <p
                          className="font-display text-xs uppercase tracking-wide mt-0.5"
                          style={{ color: isRed ? 'var(--accent-red)' : 'var(--accent-amber)', opacity: 0.8 }}
                        >
                          {isRed ? 'Sobrecapacidad' : 'Espera extendida'} ·{' '}
                          <span className="font-mono" style={{ fontFamily: '"JetBrains Mono", monospace' }}>
                            {new Date(alerta.creada_at).toLocaleTimeString('es-GT', { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </p>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        {/* Resumen de líneas */}
        <div
          className="rounded-lg overflow-hidden"
          style={{ background: 'var(--bg-surface)', border: '1px solid var(--bg-border)' }}
        >
          <div
            className="flex items-center justify-between px-5 py-3"
            style={{ borderBottom: '1px solid var(--bg-border)' }}
          >
            <p className="font-display font-semibold uppercase tracking-widest text-xs" style={{ color: 'var(--text-muted)' }}>
              Líneas de Servicio
            </p>
            <Link
              to="/lineas"
              className="font-display text-xs uppercase tracking-widest transition-colors"
              style={{ color: 'var(--accent-amber)' }}
            >
              Gestionar →
            </Link>
          </div>
          <div className="p-3 space-y-1">
            {lineas.map(linea => (
              <Link
                key={linea.id}
                to={`/lineas/${linea.id}`}
                className="flex items-center gap-3 px-3 py-2.5 rounded transition-all duration-150 group"
                style={{ color: 'var(--text-primary)' }}
                onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-elevated)'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
              >
                <span
                  className="w-7 h-7 rounded flex items-center justify-center flex-shrink-0 font-mono font-bold text-xs"
                  style={{
                    background: 'rgba(245,158,11,0.12)',
                    color: 'var(--accent-amber)',
                    border: '1px solid rgba(245,158,11,0.2)',
                    fontFamily: '"JetBrains Mono", monospace',
                  }}
                >
                  {linea.numero}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="font-body text-sm truncate" style={{ color: 'var(--text-primary)' }}>
                    {linea.nombre}
                  </p>
                  <p className="font-body text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                    {linea.origen} ↔ {linea.destino}
                  </p>
                </div>
                <span
                  className="badge"
                  style={linea.activa
                    ? { background: 'rgba(34,197,94,0.1)', color: 'var(--accent-green)', border: '1px solid rgba(34,197,94,0.2)', fontSize: '0.6rem' }
                    : { background: 'var(--bg-elevated)', color: 'var(--text-subtle)', border: '1px solid var(--bg-border)', fontSize: '0.6rem' }
                  }
                >
                  {linea.activa ? 'Activa' : 'Inactiva'}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
