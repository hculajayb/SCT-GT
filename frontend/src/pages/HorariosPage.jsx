import { useState, useEffect } from 'react'
import LoadingSpinner from '../components/LoadingSpinner'
import { lineasAPI } from '../services/api'
import { useAuth } from '../context/AuthContext'

const TIPOS_DIA = [
  { key: 'HABIL', label: 'Días Hábiles', desc: 'Lunes a Viernes' },
  { key: 'SABADO', label: 'Sábados', desc: 'Días sábado' },
  { key: 'DOMINGO_FESTIVO', label: 'Domingos y Festivos', desc: 'Domingos y días feriados' },
]

const HORARIO_DEFAULT = { HABIL: { hora_inicio: '05:00', hora_fin: '22:00' }, SABADO: { hora_inicio: '05:30', hora_fin: '21:00' }, DOMINGO_FESTIVO: { hora_inicio: '06:00', hora_fin: '20:00' } }

export default function HorariosPage() {
  const { isSupervisor, isAdmin } = useAuth()
  const canWrite = isSupervisor?.() || isAdmin?.()

  const [lineas, setLineas] = useState([])
  const [lineaSeleccionada, setLineaSeleccionada] = useState(null)
  const [horarios, setHorarios] = useState(HORARIO_DEFAULT)
  const [horariosGuardados, setHorariosGuardados] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadingHorarios, setLoadingHorarios] = useState(false)
  const [msg, setMsg] = useState('')
  const [msgType, setMsgType] = useState('ok')

  useEffect(() => {
    lineasAPI.getAll()
      .then(r => setLineas(r.data))
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  const seleccionarLinea = async (linea) => {
    setLineaSeleccionada(linea)
    setLoadingHorarios(true)
    try {
      const res = await lineasAPI.getHorarios(linea.id)
      const guardados = res.data
      setHorariosGuardados(guardados)

      // Cargar los valores actuales en el formulario
      const nuevo = { ...HORARIO_DEFAULT }
      for (const h of guardados) {
        if (nuevo[h.tipo_dia]) {
          nuevo[h.tipo_dia] = { hora_inicio: h.hora_inicio, hora_fin: h.hora_fin }
        }
      }
      setHorarios(nuevo)
    } catch (err) {
      console.error(err)
    } finally {
      setLoadingHorarios(false)
    }
  }

  const notify = (text, type = 'ok') => {
    setMsg(text); setMsgType(type)
    setTimeout(() => setMsg(''), 4000)
  }

  const handleGuardar = async (e) => {
    e.preventDefault()
    if (!lineaSeleccionada) return
    try {
      const payload = TIPOS_DIA.map(t => ({
        tipo_dia: t.key,
        hora_inicio: horarios[t.key].hora_inicio,
        hora_fin: horarios[t.key].hora_fin,
      }))
      await lineasAPI.upsertHorarios(lineaSeleccionada.id, payload)
      notify('Horarios guardados exitosamente')
      // Refrescar
      const res = await lineasAPI.getHorarios(lineaSeleccionada.id)
      setHorariosGuardados(res.data)
    } catch (err) {
      notify('Error: ' + (err.response?.data?.error || err.message), 'error')
    }
  }

  const setHora = (tipoDia, campo, valor) => {
    setHorarios(prev => ({ ...prev, [tipoDia]: { ...prev[tipoDia], [campo]: valor } }))
  }

  if (loading) return <LoadingSpinner text="Cargando líneas..." />

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Header */}
      <div>
        <p className="font-display font-semibold uppercase tracking-widest text-xs mb-1" style={{ color: 'var(--accent-amber)' }}>
          RF-05 · Horarios
        </p>
        <h1 className="page-title">Horarios de Servicio</h1>
        <p className="page-subtitle">Configuración de horarios de inicio y fin por tipo de día para cada línea</p>
      </div>

      {msg && (
        <div className="px-4 py-2 rounded text-sm font-body"
          style={{
            background: msgType === 'ok' ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)',
            color: msgType === 'ok' ? 'var(--accent-green)' : 'var(--accent-red)',
            border: `1px solid ${msgType === 'ok' ? 'rgba(34,197,94,0.2)' : 'rgba(239,68,68,0.2)'}`,
          }}>
          {msg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Panel izquierdo: lista de líneas */}
        <div className="lg:col-span-1">
          <div className="rounded-lg overflow-hidden" style={{ background: 'var(--bg-surface)', border: '1px solid var(--bg-border)' }}>
            <div className="px-4 py-3" style={{ borderBottom: '1px solid var(--bg-border)', background: 'var(--bg-elevated)' }}>
              <p className="font-display font-semibold text-xs uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
                Seleccionar Línea
              </p>
            </div>
            <div className="divide-y" style={{ borderColor: 'var(--bg-border)' }}>
              {lineas.map(linea => (
                <button
                  key={linea.id}
                  onClick={() => seleccionarLinea(linea)}
                  className="w-full text-left px-4 py-3 transition-all"
                  style={{
                    background: lineaSeleccionada?.id === linea.id ? 'rgba(245,158,11,0.08)' : 'transparent',
                    borderLeft: lineaSeleccionada?.id === linea.id ? '3px solid var(--accent-amber)' : '3px solid transparent',
                  }}
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-bold text-sm" style={{ color: 'var(--accent-amber)', fontFamily: '"JetBrains Mono", monospace' }}>
                      L{linea.numero}
                    </span>
                    <span className="font-body text-sm truncate" style={{ color: 'var(--text-primary)' }}>
                      {linea.nombre}
                    </span>
                  </div>
                  <p className="text-xs mt-0.5 ml-8 truncate" style={{ color: 'var(--text-subtle)' }}>
                    {linea.origen} → {linea.destino}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Panel derecho: formulario de horarios */}
        <div className="lg:col-span-2">
          {!lineaSeleccionada ? (
            <div className="rounded-lg flex items-center justify-center h-64"
              style={{ background: 'var(--bg-surface)', border: '1px solid var(--bg-border)' }}>
              <p className="font-display text-xs uppercase tracking-widest" style={{ color: 'var(--text-subtle)' }}>
                Selecciona una línea para ver o editar sus horarios
              </p>
            </div>
          ) : loadingHorarios ? (
            <LoadingSpinner text="Cargando horarios..." />
          ) : (
            <div className="rounded-lg overflow-hidden" style={{ background: 'var(--bg-surface)', border: '1px solid var(--bg-border)' }}>
              <div className="px-5 py-4" style={{ borderBottom: '1px solid var(--bg-border)', background: 'var(--bg-elevated)' }}>
                <p className="font-display font-bold text-sm uppercase tracking-wide" style={{ color: 'var(--text-primary)' }}>
                  Línea {lineaSeleccionada.numero} — {lineaSeleccionada.nombre}
                </p>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  {horariosGuardados.length > 0 ? `${horariosGuardados.length} horarios configurados` : 'Sin horarios configurados aún'}
                </p>
              </div>

              <form onSubmit={handleGuardar} className="p-5 space-y-5">
                {TIPOS_DIA.map(tipo => (
                  <div key={tipo.key} className="rounded-lg p-4"
                    style={{ background: 'var(--bg-base)', border: '1px solid var(--bg-border)' }}>
                    <div className="mb-3">
                      <p className="font-display font-semibold text-sm uppercase tracking-wide" style={{ color: 'var(--text-primary)' }}>
                        {tipo.label}
                      </p>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{tipo.desc}</p>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-display uppercase tracking-wide mb-1" style={{ color: 'var(--text-muted)' }}>
                          Inicio servicio
                        </label>
                        <input
                          type="time"
                          className="input-dark w-full"
                          value={horarios[tipo.key].hora_inicio}
                          onChange={e => setHora(tipo.key, 'hora_inicio', e.target.value)}
                          disabled={!canWrite}
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-display uppercase tracking-wide mb-1" style={{ color: 'var(--text-muted)' }}>
                          Fin servicio
                        </label>
                        <input
                          type="time"
                          className="input-dark w-full"
                          value={horarios[tipo.key].hora_fin}
                          onChange={e => setHora(tipo.key, 'hora_fin', e.target.value)}
                          disabled={!canWrite}
                          required
                        />
                      </div>
                    </div>
                  </div>
                ))}

                {canWrite && (
                  <button type="submit"
                    className="w-full py-2.5 rounded font-display font-semibold text-sm uppercase tracking-wide transition-all"
                    style={{ background: 'var(--accent-amber)', color: '#07080a' }}>
                    Guardar Horarios
                  </button>
                )}
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
