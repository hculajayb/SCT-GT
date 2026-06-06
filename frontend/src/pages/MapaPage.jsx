import { useState, useEffect } from 'react'
import LoadingSpinner from '../components/LoadingSpinner'
import { lineasAPI } from '../services/api'

const LINE_CONFIG = {
  1:  { color: '#60a5fa', dim: 'rgba(96,165,250,0.1)',  border: 'rgba(96,165,250,0.25)'  },
  2:  { color: '#f87171', dim: 'rgba(248,113,113,0.1)', border: 'rgba(248,113,113,0.25)' },
  6:  { color: '#4ade80', dim: 'rgba(74,222,128,0.1)',  border: 'rgba(74,222,128,0.25)'  },
  7:  { color: '#fb923c', dim: 'rgba(251,146,60,0.1)',  border: 'rgba(251,146,60,0.25)'  },
  12: { color: '#c084fc', dim: 'rgba(192,132,252,0.1)', border: 'rgba(192,132,252,0.25)' },
  13: { color: '#2dd4bf', dim: 'rgba(45,212,191,0.1)',  border: 'rgba(45,212,191,0.25)'  },
  18: { color: '#facc15', dim: 'rgba(250,204,21,0.1)',  border: 'rgba(250,204,21,0.25)'  },
}
const DEFAULT_CFG = { color: 'var(--accent-amber)', dim: 'rgba(245,158,11,0.1)', border: 'rgba(245,158,11,0.25)' }

export default function MapaPage() {
  const [lineas, setLineas] = useState([])
  const [loading, setLoading] = useState(true)
  const [lineaSeleccionada, setLineaSeleccionada] = useState(null)
  const [estacionesDetalle, setEstacionesDetalle] = useState([])

  useEffect(() => {
    lineasAPI.getAll()
      .then(r => setLineas(r.data))
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  const handleSelectLinea = async (linea) => {
    if (lineaSeleccionada?.id === linea.id) {
      setLineaSeleccionada(null)
      setEstacionesDetalle([])
      return
    }
    setLineaSeleccionada(linea)
    try {
      const res = await lineasAPI.getEstaciones(linea.id)
      setEstacionesDetalle(res.data)
    } catch {}
  }

  if (loading) return <LoadingSpinner text="Cargando mapa..." />

  return (
    <div className="space-y-6 animate-fade-up">
      <div>
        <p className="font-display font-semibold uppercase tracking-widest text-xs mb-1" style={{ color: 'var(--accent-amber)' }}>
          Red de Transporte
        </p>
        <h1 className="page-title">Mapa de Líneas</h1>
        <p className="page-subtitle">Haz clic en una línea para ver el recorrido completo</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Diagrama */}
        <div
          className="lg:col-span-2 rounded-lg p-5"
          style={{ background: 'var(--bg-surface)', border: '1px solid var(--bg-border)' }}
        >
          <p className="font-display text-xs uppercase tracking-widest mb-5" style={{ color: 'var(--text-muted)' }}>
            Red de Líneas
          </p>
          <div className="space-y-2">
            {lineas.map(linea => {
              const cfg = LINE_CONFIG[linea.numero] || DEFAULT_CFG
              const isSelected = lineaSeleccionada?.id === linea.id
              return (
                <div
                  key={linea.id}
                  onClick={() => handleSelectLinea(linea)}
                  className="cursor-pointer rounded-lg p-4 transition-all duration-150"
                  style={{
                    background: isSelected ? cfg.dim : 'var(--bg-base)',
                    border: `1px solid ${isSelected ? cfg.border : 'var(--bg-border)'}`,
                    transform: isSelected ? 'none' : undefined,
                  }}
                  onMouseEnter={e => { if (!isSelected) { e.currentTarget.style.background = 'var(--bg-elevated)'; e.currentTarget.style.borderColor = cfg.border } }}
                  onMouseLeave={e => { if (!isSelected) { e.currentTarget.style.background = 'var(--bg-base)'; e.currentTarget.style.borderColor = 'var(--bg-border)' } }}
                >
                  <div className="flex items-center gap-3 mb-3">
                    <div
                      className="w-8 h-8 rounded flex items-center justify-center font-mono font-bold text-sm flex-shrink-0"
                      style={{ background: cfg.dim, color: cfg.color, border: `1px solid ${cfg.border}`, fontFamily: '"JetBrains Mono", monospace' }}
                    >
                      {linea.numero}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-display font-semibold uppercase tracking-wide text-xs truncate" style={{ color: 'var(--text-primary)' }}>
                        {linea.nombre}
                      </p>
                      <p className="font-body text-xs" style={{ color: 'var(--text-muted)' }}>
                        {linea.distancia_total_km} km ·{' '}
                        <span style={{ fontFamily: '"JetBrains Mono", monospace' }}>{linea._count?.buses ?? 0}</span> buses
                      </p>
                    </div>
                    {isSelected && (
                      <span className="font-display text-xs uppercase tracking-widest" style={{ color: cfg.color }}>
                        Seleccionada
                      </span>
                    )}
                  </div>

                  {/* Route diagram */}
                  <div className="flex items-center gap-0 overflow-x-auto pb-1">
                    <div className="flex-shrink-0 flex flex-col items-center">
                      <div
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ background: cfg.color, boxShadow: isSelected ? `0 0 6px ${cfg.color}` : 'none' }}
                      />
                      <p className="text-xs mt-1 max-w-[64px] text-center leading-tight truncate" style={{ color: 'var(--text-muted)', fontSize: '0.6rem' }}>
                        {linea.origen?.split('(')[0]}
                      </p>
                    </div>

                    <div className="flex-1 h-px mx-1" style={{ background: cfg.color, opacity: 0.5, minWidth: 16 }} />

                    {Array.from({ length: Math.min((linea._count?.estaciones ?? 4) - 2, 6) }).map((_, i) => (
                      <div key={i} className="flex-shrink-0 flex flex-col items-center">
                        <div className="w-1.5 h-1.5 rounded-full" style={{ background: 'var(--bg-elevated)', border: `1px solid ${cfg.color}` }} />
                        <div className="h-5" />
                      </div>
                    ))}

                    <div className="flex-1 h-px mx-1" style={{ background: cfg.color, opacity: 0.5, minWidth: 16 }} />

                    <div className="flex-shrink-0 flex flex-col items-center">
                      <div
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ background: cfg.color, boxShadow: isSelected ? `0 0 6px ${cfg.color}` : 'none' }}
                      />
                      <p className="text-xs mt-1 max-w-[64px] text-center leading-tight truncate" style={{ color: 'var(--text-muted)', fontSize: '0.6rem' }}>
                        {linea.destino?.split('(')[0]}
                      </p>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Panel detalle */}
        <div
          className="rounded-lg p-5"
          style={{ background: 'var(--bg-surface)', border: '1px solid var(--bg-border)' }}
        >
          {!lineaSeleccionada ? (
            <div className="h-full flex flex-col py-8">
              <p className="font-display text-xs uppercase tracking-widest mb-6" style={{ color: 'var(--text-muted)' }}>
                Leyenda
              </p>
              <div className="space-y-2.5">
                {lineas.map(l => {
                  const cfg = LINE_CONFIG[l.numero] || DEFAULT_CFG
                  return (
                    <button
                      key={l.id}
                      onClick={() => handleSelectLinea(l)}
                      className="flex items-center gap-2.5 w-full text-left transition-colors group"
                    >
                      <div
                        className="w-2 h-2 rounded-full flex-shrink-0"
                        style={{ background: cfg.color, boxShadow: `0 0 4px ${cfg.color}` }}
                      />
                      <span
                        className="font-mono font-medium text-xs flex-shrink-0"
                        style={{ color: cfg.color, fontFamily: '"JetBrains Mono", monospace', width: '1.5rem' }}
                      >
                        {l.numero}
                      </span>
                      <span className="font-body text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                        {l.nombre}
                      </span>
                    </button>
                  )
                })}
              </div>
              <div className="mt-auto pt-6">
                <p className="font-body text-xs" style={{ color: 'var(--text-subtle)' }}>
                  Selecciona una línea en el diagrama para ver sus estaciones en detalle.
                </p>
              </div>
            </div>
          ) : (
            <div>
              {(() => {
                const cfg = LINE_CONFIG[lineaSeleccionada.numero] || DEFAULT_CFG
                return (
                  <>
                    <div className="flex items-center gap-3 mb-5">
                      <div
                        className="w-10 h-10 rounded-lg flex items-center justify-center font-mono font-bold text-base flex-shrink-0"
                        style={{ background: cfg.dim, color: cfg.color, border: `1px solid ${cfg.border}`, fontFamily: '"JetBrains Mono", monospace' }}
                      >
                        {lineaSeleccionada.numero}
                      </div>
                      <div>
                        <p className="font-display font-bold uppercase tracking-wide text-sm" style={{ color: 'var(--text-primary)' }}>
                          {lineaSeleccionada.nombre}
                        </p>
                        <p className="font-body text-xs" style={{ color: 'var(--text-muted)' }}>
                          {lineaSeleccionada.distancia_total_km} km totales
                        </p>
                      </div>
                    </div>

                    <p className="font-display text-xs uppercase tracking-widest mb-4" style={{ color: 'var(--text-muted)' }}>
                      Estaciones en orden
                    </p>
                    <div className="relative pl-5 overflow-y-auto max-h-100">
                      <div
                        className="absolute left-1.5 top-2 bottom-2 w-px"
                        style={{ background: `${cfg.color}40` }}
                      />
                      <div className="space-y-2">
                        {estacionesDetalle.map((est, idx) => (
                          <div key={idx} className="relative flex items-center gap-2">
                            <div
                              className="absolute -left-3.5 w-3 h-3 rounded-full flex-shrink-0"
                              style={{
                                background: idx === 0 || idx === estacionesDetalle.length - 1 ? cfg.color : 'var(--bg-elevated)',
                                border: `1px solid ${cfg.color}`,
                                boxShadow: (idx === 0 || idx === estacionesDetalle.length - 1) ? `0 0 6px ${cfg.color}` : 'none',
                              }}
                            />
                            <div
                              className="flex-1 rounded px-3 py-2"
                              style={{ background: 'var(--bg-base)', border: '1px solid var(--bg-border)' }}
                            >
                              <p className="font-body text-xs font-medium" style={{ color: 'var(--text-primary)' }}>
                                {est.estacion?.nombre || est.nombre}
                              </p>
                              <p className="font-body text-xs" style={{ color: 'var(--text-subtle)' }}>
                                Z.{est.estacion?.zona || '—'}
                                {est.distancia_desde_anterior_km && ` · +${est.distancia_desde_anterior_km}km`}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )
              })()}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
