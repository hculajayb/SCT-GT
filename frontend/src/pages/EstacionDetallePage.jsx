import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import LoadingSpinner from '../components/LoadingSpinner'
import { estacionesAPI } from '../services/api'

const accesoStyle = {
  ENTRADA:      { background: 'rgba(34,197,94,0.1)', color: 'var(--accent-green)', border: '1px solid rgba(34,197,94,0.2)' },
  SALIDA:       { background: 'rgba(239,68,68,0.1)', color: 'var(--accent-red)', border: '1px solid rgba(239,68,68,0.2)' },
  ENTRADA_SALIDA: { background: 'rgba(6,182,212,0.1)', color: 'var(--accent-cyan)', border: '1px solid rgba(6,182,212,0.2)' },
}

export default function EstacionDetallePage() {
  const { id } = useParams()
  const [estacion, setEstacion] = useState(null)
  const [accesos, setAccesos] = useState([])
  const [busesEnRuta, setBusesEnRuta] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      estacionesAPI.getById(id),
      estacionesAPI.getAccesos(id),
      estacionesAPI.getBusesEnRuta(id),
    ])
      .then(([estRes, accRes, busRes]) => {
        setEstacion(estRes.data)
        setAccesos(accRes.data)
        setBusesEnRuta(busRes.data)
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [id])

  if (loading) return <LoadingSpinner text="Cargando estación..." />
  if (!estacion) return (
    <div className="py-16 text-center">
      <p className="font-display text-xs uppercase tracking-widest" style={{ color: 'var(--text-subtle)' }}>Estación no encontrada</p>
    </div>
  )

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Header */}
      <div>
        <Link
          to="/estaciones"
          className="font-display text-xs uppercase tracking-widest transition-colors mb-3 inline-block"
          style={{ color: 'var(--text-muted)' }}
        >
          ← Estaciones
        </Link>
        <div className="flex items-center gap-3">
          <h1 className="page-title">{estacion.nombre}</h1>
          <span
            className="badge"
            style={{ background: 'rgba(6,182,212,0.1)', color: 'var(--accent-cyan)', border: '1px solid rgba(6,182,212,0.2)', fontSize: '0.65rem' }}
          >
            Zona {estacion.zona}
          </span>
        </div>
      </div>

      {/* Info cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {[
          { label: 'Dirección', value: estacion.direccion },
          { label: 'Capacidad Máx.', value: `${estacion.capacidad_max_pasajeros} pasajeros` },
          { label: 'Municipalidad', value: estacion.municipalidad?.nombre || '—' },
        ].map(({ label, value }) => (
          <div
            key={label}
            className="rounded-lg px-4 py-3"
            style={{ background: 'var(--bg-surface)', border: '1px solid var(--bg-border)' }}
          >
            <p className="font-display text-xs uppercase tracking-widest mb-1" style={{ color: 'var(--text-muted)' }}>{label}</p>
            <p className="font-body font-medium text-sm" style={{ color: 'var(--text-primary)' }}>{value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Accesos y guardias */}
        <div
          className="rounded-lg p-5"
          style={{ background: 'var(--bg-surface)', border: '1px solid var(--bg-border)' }}
        >
          <p className="font-display text-xs uppercase tracking-widest mb-4" style={{ color: 'var(--text-muted)' }}>
            Accesos ({accesos.length})
          </p>
          {accesos.length === 0 ? (
            <p className="font-body text-sm" style={{ color: 'var(--text-subtle)' }}>Sin accesos registrados</p>
          ) : (
            <div className="space-y-2">
              {accesos.map(acc => (
                <div
                  key={acc.id}
                  className="rounded px-3 py-2.5"
                  style={{ background: 'var(--bg-base)', border: '1px solid var(--bg-border)' }}
                >
                  <div className="flex items-center justify-between mb-1">
                    <p className="font-body font-medium text-sm" style={{ color: 'var(--text-primary)' }}>{acc.nombre}</p>
                    <span
                      className="badge"
                      style={{ ...(accesoStyle[acc.tipo] || accesoStyle.ENTRADA_SALIDA), fontSize: '0.6rem' }}
                    >
                      {acc.tipo}
                    </span>
                  </div>
                  {acc.guardias?.length > 0 && (
                    <div className="mt-1.5 space-y-0.5">
                      {acc.guardias.map(g => (
                        <p key={g.id} className="font-body text-xs" style={{ color: 'var(--text-muted)' }}>
                          <span style={{ color: 'var(--accent-cyan)' }}>▸</span> {g.nombres} {g.apellidos}
                          <span style={{ color: 'var(--text-subtle)' }}> · Turno {g.turno}</span>
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-4">
          {/* Operador y PC */}
          <div
            className="rounded-lg p-5"
            style={{ background: 'var(--bg-surface)', border: '1px solid var(--bg-border)' }}
          >
            <p className="font-display text-xs uppercase tracking-widest mb-3" style={{ color: 'var(--text-muted)' }}>
              Operador y PC de Trabajo
            </p>
            {estacion.operador ? (
              <div className="space-y-1.5">
                {[
                  ['Operador', `${estacion.operador.nombres} ${estacion.operador.apellidos}`],
                  ['Teléfono', estacion.operador.telefono],
                  ['Turno', estacion.operador.turno],
                ].map(([label, value]) => (
                  <div key={label} className="flex gap-2 text-sm">
                    <span className="font-display text-xs uppercase tracking-wide w-20 flex-shrink-0 pt-0.5" style={{ color: 'var(--text-muted)' }}>{label}</span>
                    <span className="font-body" style={{ color: 'var(--text-primary)' }}>{value}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="font-body text-sm" style={{ color: 'var(--text-subtle)' }}>Sin operador asignado</p>
            )}

            {estacion.pc_trabajo && (
              <div className="mt-3 pt-3 space-y-1.5" style={{ borderTop: '1px solid var(--bg-border)' }}>
                {[
                  ['Código', estacion.pc_trabajo.codigo],
                  ['IP', estacion.pc_trabajo.ip_address],
                  ['SO', estacion.pc_trabajo.sistema_operativo],
                ].map(([label, value]) => (
                  <div key={label} className="flex gap-2 text-sm">
                    <span className="font-display text-xs uppercase tracking-wide w-20 flex-shrink-0 pt-0.5" style={{ color: 'var(--text-muted)' }}>{label}</span>
                    <span style={{ color: 'var(--text-primary)', fontFamily: '"JetBrains Mono", monospace', fontSize: '0.8125rem' }}>{value}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Buses en ruta */}
          <div
            className="rounded-lg p-5"
            style={{ background: 'var(--bg-surface)', border: '1px solid var(--bg-border)' }}
          >
            <div className="flex items-center gap-2 mb-3">
              {busesEnRuta.length > 0 && <span className="live-dot" />}
              <p className="font-display text-xs uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
                Buses en Ruta ({busesEnRuta.length})
              </p>
            </div>
            {busesEnRuta.length === 0 ? (
              <p className="font-body text-sm" style={{ color: 'var(--text-subtle)' }}>
                No hay buses en esta estación
              </p>
            ) : (
              <div className="space-y-1.5">
                {busesEnRuta.map(bus => (
                  <div
                    key={bus.id}
                    className="flex items-center gap-3 px-3 py-2 rounded"
                    style={{ background: 'var(--bg-base)', border: '1px solid var(--bg-border)' }}
                  >
                    <span className="font-mono font-medium" style={{ color: 'var(--accent-amber)', fontFamily: '"JetBrains Mono", monospace', fontSize: '0.8125rem' }}>
                      {bus.numero_placa}
                    </span>
                    <span className="font-body text-xs" style={{ color: 'var(--text-muted)' }}>
                      {bus.pasajeros_actuales}/{bus.capacidad_max_pasajeros} pas.
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
