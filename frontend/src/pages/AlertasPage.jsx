import { useState, useEffect } from 'react'
import LoadingSpinner from '../components/LoadingSpinner'
import { alertasAPI } from '../services/api'
import { useAuth } from '../context/AuthContext'

export default function AlertasPage() {
  const { isOperador } = useAuth()
  const [alertas, setAlertas] = useState([])
  const [loading, setLoading] = useState(true)
  const [resolviendo, setResolviendo] = useState(null)
  const [msg, setMsg] = useState('')

  const fetchAlertas = async () => {
    try {
      const res = await alertasAPI.getAll()
      setAlertas(res.data)
    } catch (err) {
      console.error('Error al cargar alertas:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchAlertas()
    const interval = setInterval(fetchAlertas, 30000)
    return () => clearInterval(interval)
  }, [])

  const handleResolver = async (id) => {
    setResolviendo(id)
    try {
      await alertasAPI.resolver(id)
      setMsg('Alerta marcada como resuelta')
      fetchAlertas()
    } catch (err) {
      setMsg('Error al resolver: ' + (err.response?.data?.error || err.message))
    } finally {
      setResolviendo(null)
    }
  }

  if (loading) return <LoadingSpinner text="Cargando alertas..." />

  const sobrecapacidad = alertas.filter(a => a.tipo === 'SOBRECAPACIDAD')
  const esperaExtendida = alertas.filter(a => a.tipo === 'ESPERA_EXTENDIDA')

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <p className="font-display font-semibold uppercase tracking-widest text-xs mb-1" style={{ color: 'var(--accent-red)' }}>
            Monitoreo
          </p>
          <h1 className="page-title">Panel de Alertas</h1>
        </div>
        <div className="flex items-center gap-2 pb-1">
          <span className="live-dot" />
          <span className="font-display text-xs uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
            Actualización cada 30s
          </span>
        </div>
      </div>

      {/* Toast message */}
      {msg && (
        <div
          className="flex items-center justify-between px-4 py-3 rounded-lg text-sm font-body"
          style={{ background: 'var(--bg-elevated)', border: '1px solid var(--bg-border)', color: 'var(--text-primary)' }}
        >
          <span>{msg}</span>
          <button
            onClick={() => setMsg('')}
            className="ml-4 text-xs font-display uppercase tracking-wider transition-colors"
            style={{ color: 'var(--text-muted)' }}
          >
            Cerrar
          </button>
        </div>
      )}

      {/* Counters */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[
          { label: 'Sobrecapacidad', value: sobrecapacidad.length, accent: 'var(--accent-red)', dim: 'rgba(239,68,68,0.1)', border: 'rgba(239,68,68,0.2)' },
          { label: 'Espera Extendida', value: esperaExtendida.length, accent: 'var(--accent-amber)', dim: 'rgba(245,158,11,0.1)', border: 'rgba(245,158,11,0.2)' },
          { label: 'Total Activas', value: alertas.length, accent: 'var(--text-muted)', dim: 'var(--bg-elevated)', border: 'var(--bg-border)' },
        ].map(({ label, value, accent, dim, border }) => (
          <div
            key={label}
            className="rounded-lg px-5 py-4 flex items-center gap-4"
            style={{ background: dim, border: `1px solid ${border}` }}
          >
            <p
              className="font-mono tabular-nums"
              style={{ fontSize: '2rem', fontWeight: 500, color: accent, fontFamily: '"JetBrains Mono", monospace', lineHeight: 1 }}
            >
              {value}
            </p>
            <p
              className="font-display font-semibold uppercase tracking-wide"
              style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}
            >
              {label}
            </p>
          </div>
        ))}
      </div>

      {/* Alert list / empty state */}
      {alertas.length === 0 ? (
        <div
          className="rounded-lg p-16 text-center"
          style={{ background: 'var(--bg-surface)', border: '1px solid var(--bg-border)' }}
        >
          <p className="font-display font-bold text-2xl uppercase tracking-wider mb-2" style={{ color: 'var(--accent-green)' }}>
            ✓ Sistema Normal
          </p>
          <p className="font-body text-sm" style={{ color: 'var(--text-muted)' }}>
            No hay alertas activas en este momento
          </p>
        </div>
      ) : (
        <div
          className="rounded-lg overflow-hidden"
          style={{ background: 'var(--bg-surface)', border: '1px solid var(--bg-border)' }}
        >
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr style={{ background: 'var(--bg-elevated)', borderBottom: '1px solid var(--bg-border)' }}>
                  {['Tipo', 'Bus', 'Estación', 'Mensaje', 'Fecha', 'Acción'].map(h => (
                    <th
                      key={h}
                      className="text-left px-4 py-3 font-display font-semibold uppercase tracking-widest whitespace-nowrap"
                      style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {alertas.map(alerta => {
                  const isRed = alerta.tipo === 'SOBRECAPACIDAD'
                  return (
                    <tr
                      key={alerta.id}
                      style={{ borderBottom: '1px solid var(--bg-border)' }}
                      onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-elevated)'}
                      onMouseLeave={e => e.currentTarget.style.background = isRed ? 'rgba(239,68,68,0.04)' : 'rgba(245,158,11,0.04)'}
                    >
                      <td className="px-4 py-3">
                        <span
                          className="badge"
                          style={isRed
                            ? { background: 'rgba(239,68,68,0.1)', color: 'var(--accent-red)', border: '1px solid rgba(239,68,68,0.2)', fontSize: '0.6rem' }
                            : { background: 'rgba(245,158,11,0.1)', color: 'var(--accent-amber)', border: '1px solid rgba(245,158,11,0.2)', fontSize: '0.6rem' }
                          }
                        >
                          {isRed ? 'Sobrecapacidad' : 'Espera Extendida'}
                        </span>
                      </td>
                      <td
                        className="px-4 py-3 data-mono"
                        style={{ color: 'var(--text-primary)', fontFamily: '"JetBrains Mono", monospace', fontSize: '0.8125rem' }}
                      >
                        {alerta.bus?.numero_placa || `#${alerta.bus_id}`}
                      </td>
                      <td className="px-4 py-3 font-body" style={{ color: 'var(--text-muted)' }}>
                        {alerta.estacion?.nombre
                          ? alerta.estacion.nombre
                          : alerta.estacion_id
                            ? `Est. #${alerta.estacion_id}`
                            : <span style={{ color: 'var(--text-subtle)' }}>—</span>
                        }
                      </td>
                      <td className="px-4 py-3 font-body max-w-xs truncate" style={{ color: 'var(--text-primary)' }}>
                        {alerta.mensaje}
                      </td>
                      <td
                        className="px-4 py-3 whitespace-nowrap"
                        style={{ color: 'var(--text-muted)', fontFamily: '"JetBrains Mono", monospace', fontSize: '0.75rem' }}
                      >
                        {new Date(alerta.creada_at).toLocaleString('es-GT')}
                      </td>
                      <td className="px-4 py-3">
                        {isOperador() ? (
                          <button
                            onClick={() => handleResolver(alerta.id)}
                            disabled={resolviendo === alerta.id}
                            className="btn-danger disabled:opacity-40"
                            style={{ cursor: resolviendo === alerta.id ? 'not-allowed' : 'pointer' }}
                          >
                            {resolviendo === alerta.id ? 'Resolviendo…' : 'Resolver'}
                          </button>
                        ) : (
                          <span style={{ color: 'var(--text-subtle)', fontSize: '0.75rem' }}>Sin permiso</span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
