import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import LoadingSpinner from '../components/LoadingSpinner'
import { lineasAPI } from '../services/api'

const stateStyle = {
  ACTIVO:        { background: 'rgba(34,197,94,0.1)', color: 'var(--accent-green)', border: '1px solid rgba(34,197,94,0.2)' },
  INACTIVO:      { background: 'var(--bg-elevated)', color: 'var(--text-subtle)', border: '1px solid var(--bg-border)' },
  MANTENIMIENTO: { background: 'rgba(245,158,11,0.1)', color: 'var(--accent-amber)', border: '1px solid rgba(245,158,11,0.2)' },
}

export default function LineaDetallePage() {
  const { id } = useParams()
  const [linea, setLinea] = useState(null)
  const [estaciones, setEstaciones] = useState([])
  const [buses, setBuses] = useState([])
  const [distancia, setDistancia] = useState(null)
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('estaciones')

  useEffect(() => {
    Promise.all([
      lineasAPI.getById(id),
      lineasAPI.getEstaciones(id),
      lineasAPI.getBuses(id),
      lineasAPI.getDistancia(id),
    ])
      .then(([lineaRes, estRes, busRes, distRes]) => {
        setLinea(lineaRes.data)
        setEstaciones(estRes.data)
        setBuses(busRes.data)
        setDistancia(distRes.data)
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [id])

  if (loading) return <LoadingSpinner text="Cargando línea..." />
  if (!linea) return (
    <div className="py-16 text-center">
      <p className="font-display text-xs uppercase tracking-widest" style={{ color: 'var(--text-subtle)' }}>Línea no encontrada</p>
    </div>
  )

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Header */}
      <div>
        <Link
          to="/lineas"
          className="font-display text-xs uppercase tracking-widest transition-colors mb-3 inline-block"
          style={{ color: 'var(--text-muted)' }}
        >
          ← Líneas
        </Link>
        <div className="flex items-center gap-3">
          <span
            className="w-11 h-11 rounded-lg flex items-center justify-center font-mono font-bold text-lg flex-shrink-0"
            style={{ background: 'rgba(245,158,11,0.12)', color: 'var(--accent-amber)', border: '1px solid rgba(245,158,11,0.25)', fontFamily: '"JetBrains Mono", monospace' }}
          >
            {linea.numero}
          </span>
          <div>
            <h1 className="page-title">{linea.nombre}</h1>
          </div>
          <span
            className="badge ml-2"
            style={linea.activa
              ? { background: 'rgba(34,197,94,0.1)', color: 'var(--accent-green)', border: '1px solid rgba(34,197,94,0.2)', fontSize: '0.6rem' }
              : { background: 'var(--bg-elevated)', color: 'var(--text-subtle)', border: '1px solid var(--bg-border)', fontSize: '0.6rem' }
            }
          >
            {linea.activa ? 'Activa' : 'Inactiva'}
          </span>
        </div>
      </div>

      {/* Info cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Origen', value: linea.origen },
          { label: 'Destino', value: linea.destino },
          { label: 'Distancia', value: `${distancia?.distanciaTotal ?? linea.distancia_total_km ?? '—'} km` },
          { label: 'Estaciones', value: estaciones.length },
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

      {/* Tabs */}
      <div className="flex gap-1" style={{ borderBottom: '1px solid var(--bg-border)', paddingBottom: 0 }}>
        {[
          { key: 'estaciones', label: `Estaciones (${estaciones.length})` },
          { key: 'buses', label: `Buses (${buses.length})` },
          ...(linea.mapa_url ? [{ key: 'mapa', label: 'Mapa' }] : []),
        ].map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className="px-5 py-2.5 font-display font-medium uppercase tracking-wider text-xs transition-all duration-150"
            style={{
              color: tab === t.key ? 'var(--accent-amber)' : 'var(--text-muted)',
              borderBottom: tab === t.key ? '2px solid var(--accent-amber)' : '2px solid transparent',
              marginBottom: '-1px',
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Estaciones timeline */}
      {tab === 'estaciones' && (
        <div
          className="rounded-lg p-5"
          style={{ background: 'var(--bg-surface)', border: '1px solid var(--bg-border)' }}
        >
          <p className="font-display text-xs uppercase tracking-widest mb-5" style={{ color: 'var(--text-muted)' }}>
            Recorrido en orden
          </p>
          <div className="relative pl-8">
            {/* Vertical line */}
            <div
              className="absolute left-3.5 top-2 bottom-2 w-px"
              style={{ background: 'var(--bg-border)' }}
            />
            <div className="space-y-3">
              {estaciones.map((est, idx) => (
                <div key={est.estacion?.id || idx} className="relative flex items-start gap-4">
                  <div
                    className="absolute -left-5 w-5 h-5 rounded-full flex items-center justify-center font-mono font-bold flex-shrink-0 z-10"
                    style={{
                      background: idx === 0 || idx === estaciones.length - 1 ? 'var(--accent-amber)' : 'var(--bg-elevated)',
                      color: idx === 0 || idx === estaciones.length - 1 ? '#07080a' : 'var(--text-muted)',
                      border: `1px solid ${idx === 0 || idx === estaciones.length - 1 ? 'var(--accent-amber)' : 'var(--bg-border)'}`,
                      fontFamily: '"JetBrains Mono", monospace',
                      fontSize: '0.55rem',
                    }}
                  >
                    {est.orden_secuencia || idx + 1}
                  </div>
                  <div
                    className="flex-1 rounded px-3 py-2.5 transition-colors"
                    style={{ background: 'var(--bg-base)', border: '1px solid var(--bg-border)' }}
                    onMouseEnter={e => e.currentTarget.style.borderColor = 'rgba(245,158,11,0.3)'}
                    onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--bg-border)'}
                  >
                    <Link
                      to={`/estaciones/${est.estacion?.id || est.estacion_id}`}
                      className="font-body font-medium text-sm transition-colors"
                      style={{ color: 'var(--accent-amber)' }}
                    >
                      {est.estacion?.nombre || est.nombre}
                    </Link>
                    <p className="font-body text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                      Zona {est.estacion?.zona || '—'}
                      {est.distancia_desde_anterior_km && (
                        <span style={{ color: 'var(--text-subtle)' }}> · +{est.distancia_desde_anterior_km} km</span>
                      )}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Mapa de Google Maps */}
      {tab === 'mapa' && linea.mapa_url && (
        <div className="rounded-lg overflow-hidden" style={{ background: 'var(--bg-surface)', border: '1px solid var(--bg-border)' }}>
          <div className="px-5 py-3 flex items-center justify-between" style={{ borderBottom: '1px solid var(--bg-border)', background: 'var(--bg-elevated)' }}>
            <div>
              <p className="font-display font-semibold text-xs uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
                Recorrido oficial — Google Maps
              </p>
              <p className="font-body text-xs mt-0.5" style={{ color: 'var(--text-subtle)' }}>
                Línea {linea.numero} · {linea.nombre}
              </p>
            </div>
            <a
              href={linea.mapa_url}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded font-display text-xs uppercase tracking-wide transition-all"
              style={{ border: '1px solid rgba(245,158,11,0.3)', color: 'var(--accent-amber)' }}
            >
              Abrir en Google Maps ↗
            </a>
          </div>
          <div style={{ height: '520px', position: 'relative' }}>
            <iframe
              src={linea.mapa_url
                .replace('/viewer?', '/embed?')
                .replace('&femb=1', '')
                .replace('femb=1&', '')}
              width="100%"
              height="100%"
              style={{ border: 'none', display: 'block' }}
              allowFullScreen
              loading="lazy"
              title={`Mapa Línea ${linea.numero}`}
            />
          </div>
        </div>
      )}

      {/* Buses */}
      {tab === 'buses' && (
        <div
          className="rounded-lg overflow-hidden"
          style={{ background: 'var(--bg-surface)', border: '1px solid var(--bg-border)' }}
        >
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr style={{ background: 'var(--bg-elevated)', borderBottom: '1px solid var(--bg-border)' }}>
                  {['Placa', 'Modelo', 'Año', 'Capacidad', 'Pasajeros', 'Estado'].map(h => (
                    <th key={h} className="text-left px-4 py-3 font-display font-semibold uppercase tracking-widest" style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {buses.map(bus => (
                  <tr
                    key={bus.id}
                    style={{ borderBottom: '1px solid var(--bg-border)' }}
                    onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-elevated)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                  >
                    <td className="px-4 py-3 font-medium" style={{ color: 'var(--text-primary)', fontFamily: '"JetBrains Mono", monospace', fontSize: '0.8125rem' }}>
                      {bus.numero_placa}
                    </td>
                    <td className="px-4 py-3 font-body" style={{ color: 'var(--text-muted)' }}>{bus.modelo}</td>
                    <td className="px-4 py-3 font-body" style={{ color: 'var(--text-muted)' }}>{bus.anio}</td>
                    <td className="px-4 py-3 font-mono tabular-nums" style={{ color: 'var(--text-primary)', fontFamily: '"JetBrains Mono", monospace', fontSize: '0.8125rem' }}>
                      {bus.capacidad_max_pasajeros}
                    </td>
                    <td className="px-4 py-3 font-body text-sm" style={{ color: 'var(--text-muted)' }}>
                      <span style={{ color: 'var(--text-primary)', fontFamily: '"JetBrains Mono", monospace', fontSize: '0.8125rem' }}>
                        {bus.pasajeros_actuales}
                      </span>
                      <span style={{ color: 'var(--text-subtle)', fontSize: '0.7rem' }}> / {bus.capacidad_max_pasajeros}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="badge" style={{ ...(stateStyle[bus.estado] || stateStyle.INACTIVO), fontSize: '0.6rem' }}>
                        {bus.estado}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
