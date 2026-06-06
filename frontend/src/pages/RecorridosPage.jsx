import { useState, useEffect } from 'react'
import LoadingSpinner from '../components/LoadingSpinner'
import { recorridosAPI, busesAPI, estacionesAPI, lineasAPI } from '../services/api'
import { useAuth } from '../context/AuthContext'

const fmt = (iso) => iso
  ? new Date(iso).toLocaleString('es-GT', { dateStyle: 'short', timeStyle: 'short' })
  : '—'

const FORM_INIT = { bus_id: '', estacion_id: '', linea_id: '', orden_visita: 1, pasajeros_registrados: 0 }

export default function RecorridosPage() {
  const { isOperador, isSupervisor, isAdmin } = useAuth()
  const canCreate = isOperador?.() || isSupervisor?.() || isAdmin?.()
  const canAdmin  = isAdmin?.()

  const [recorridos,         setRecorridos]         = useState([])
  const [buses,              setBuses]              = useState([])
  const [estaciones,         setEstaciones]         = useState([])  // todas (para edición)
  const [lineas,             setLineas]             = useState([])
  const [lineasConEstaciones,setLineasConEstaciones] = useState([])  // [{linea, estaciones:[]}]
  const [estToLinea,         setEstToLinea]         = useState({})   // estacion_id → linea
  const [loading,            setLoading]            = useState(true)

  const [showForm,   setShowForm]   = useState(false)
  const [editando,   setEditando]   = useState(null)   // id del recorrido que se edita
  const [formData,   setFormData]   = useState(FORM_INIT)

  const [filtro, setFiltro] = useState({ bus_id: '', estacion_id: '' })
  const [msg,    setMsg]    = useState('')
  const [msgType,setMsgType]= useState('ok')

  // ── Fetch ─────────────────────────────────────────────────────────────────
  const fetchRecorridos = async () => {
    try {
      let res
      if (filtro.bus_id)       res = await recorridosAPI.getByBus(filtro.bus_id)
      else if (filtro.estacion_id) res = await recorridosAPI.getByEstacion(filtro.estacion_id)
      else                     res = await recorridosAPI.getRecientes(200)
      setRecorridos(res.data)
    } catch (err) { console.error(err) }
  }

  useEffect(() => {
    const load = async () => {
      const [bRes, eRes, lRes] = await Promise.all([
        busesAPI.getAll(), estacionesAPI.getAll(), lineasAPI.getAll(),
      ])
      setBuses(bRes.data)
      setEstaciones(eRes.data)
      setLineas(lRes.data)

      // Cargar estaciones de cada línea en orden para el optgroup
      const lns = lRes.data
      const grouped = await Promise.all(
        lns.map(l => lineasAPI.getEstaciones(l.id).then(r => ({ linea: l, estaciones: r.data })))
      )
      setLineasConEstaciones(grouped)

      // Mapa estacion_id → linea (primera línea si pertenece a varias)
      const map = {}
      grouped.forEach(({ linea, estaciones: ests }) => {
        ests.forEach(le => {
          const eid = le.estacion?.id || le.estacion_id
          if (eid && !map[eid]) map[eid] = linea   // primera línea encontrada
        })
      })
      setEstToLinea(map)
    }
    load().catch(console.error).finally(() => setLoading(false))
  }, [])

  useEffect(() => { if (!loading) fetchRecorridos() }, [filtro, loading])

  const notify = (text, type = 'ok') => {
    setMsg(text); setMsgType(type)
    setTimeout(() => setMsg(''), 4000)
  }

  const field = (k, v) => setFormData(p => ({ ...p, [k]: v }))

  // Cuando se selecciona una estación, auto-asigna la línea correspondiente
  const handleEstacionChange = (estacionId) => {
    field('estacion_id', estacionId)
    if (estacionId && estToLinea[parseInt(estacionId)]) {
      field('linea_id', String(estToLinea[parseInt(estacionId)].id))
    }
  }

  // Abrir modal de creación
  const openCrear = () => {
    setEditando(null)
    setFormData(FORM_INIT)
    setShowForm(true)
  }

  // Abrir modal de edición
  const openEditar = (r) => {
    setEditando(r.id)
    setFormData({
      bus_id:               r.bus_id,
      estacion_id:          r.estacion_id,
      linea_id:             r.linea_id ?? '',
      orden_visita:         r.orden_visita,
      pasajeros_registrados:r.pasajeros_registrados,
    })
    setShowForm(true)
  }

  // Crear o editar
  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      if (editando) {
        await recorridosAPI.update(editando, formData)
        notify('Recorrido actualizado exitosamente')
      } else {
        await recorridosAPI.create(formData)
        notify('Visita registrada exitosamente')
      }
      setShowForm(false)
      setFormData(FORM_INIT)
      setEditando(null)
      fetchRecorridos()
    } catch (err) {
      notify('Error: ' + (err.response?.data?.error || err.message), 'error')
    }
  }

  // Eliminar
  const handleEliminar = async (r) => {
    if (!window.confirm(`¿Eliminar el recorrido del bus ${r.bus?.numero_placa} en "${r.estacion?.nombre}"? Esta acción no se puede deshacer.`)) return
    try {
      await recorridosAPI.remove(r.id)
      notify('Recorrido eliminado')
      fetchRecorridos()
    } catch (err) {
      notify('Error: ' + (err.response?.data?.error || err.message), 'error')
    }
  }

  if (loading) return <LoadingSpinner text="Cargando recorridos..." />

  // Columnas de la tabla — agrega "Acciones" solo para ADMIN
  const columnas = ['Bus', 'Estación', 'Línea', 'Orden', 'Fecha', 'Hora Llegada', 'Pasajeros']
  if (canAdmin) columnas.push('Acciones')

  return (
    <div className="space-y-6 animate-fade-up">

      {/* Header */}
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <p className="font-display font-semibold uppercase tracking-widest text-xs mb-1" style={{ color: 'var(--accent-green)' }}>
            RF-17 · Trazabilidad
          </p>
          <h1 className="page-title">Recorridos de Buses</h1>
          <p className="page-subtitle">Historial de visitas de cada bus a estaciones</p>
        </div>
        <div className="flex items-center gap-2">
          {canAdmin && (
            <span className="px-2 py-0.5 rounded font-display font-bold uppercase text-xs"
              style={{ background: 'rgba(239,68,68,0.1)', color: 'var(--accent-red)', border: '1px solid rgba(239,68,68,0.2)', fontSize: '0.6rem' }}>
              Admin: editar y eliminar habilitados
            </span>
          )}
          {canCreate && (
            <button onClick={openCrear}
              className="px-4 py-2 rounded font-display font-semibold text-xs uppercase tracking-wide"
              style={{ background: 'var(--accent-green)', color: '#07080a' }}>
              + Registrar Visita
            </button>
          )}
        </div>
      </div>

      {/* Mensaje */}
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

      {/* Filtros */}
      <div className="flex gap-3 flex-wrap">
        <div>
          <label className="block text-xs font-display uppercase tracking-wide mb-1" style={{ color: 'var(--text-muted)' }}>Bus</label>
          <select className="input-dark" value={filtro.bus_id}
            onChange={e => setFiltro({ bus_id: e.target.value, estacion_id: '' })}>
            <option value="">Todos los buses</option>
            {buses.map(b => <option key={b.id} value={b.id}>{b.numero_placa}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-display uppercase tracking-wide mb-1" style={{ color: 'var(--text-muted)' }}>Estación</label>
          <select className="input-dark" value={filtro.estacion_id}
            onChange={e => setFiltro({ estacion_id: e.target.value, bus_id: '' })}>
            <option value="">Todas las estaciones</option>
            {estaciones.map(est => <option key={est.id} value={est.id}>{est.nombre}</option>)}
          </select>
        </div>
        {(filtro.bus_id || filtro.estacion_id) && (
          <div className="flex items-end">
            <button onClick={() => setFiltro({ bus_id: '', estacion_id: '' })}
              className="px-3 py-2 rounded text-xs font-display uppercase tracking-wide"
              style={{ border: '1px solid var(--bg-border)', color: 'var(--text-muted)' }}>
              Limpiar
            </button>
          </div>
        )}
      </div>

      {/* Modal crear / editar */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.7)' }}
          onClick={e => e.target === e.currentTarget && setShowForm(false)}>
          <div className="w-full max-w-lg rounded-xl p-6 space-y-5"
            style={{ background: 'var(--bg-surface)', border: '1px solid var(--bg-border)' }}>

            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-lg uppercase tracking-wide" style={{ color: 'var(--text-primary)' }}>
                {editando ? 'Editar Recorrido' : 'Registrar Visita'}
              </h2>
              {editando && (
                <span className="px-2 py-0.5 rounded font-display font-bold uppercase"
                  style={{ background: 'rgba(239,68,68,0.1)', color: 'var(--accent-red)', border: '1px solid rgba(239,68,68,0.2)', fontSize: '0.6rem' }}>
                  Solo ADMIN
                </span>
              )}
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-display uppercase tracking-wide mb-1" style={{ color: 'var(--text-muted)' }}>Bus *</label>
                <select className="input-dark w-full" required value={formData.bus_id}
                  onChange={e => field('bus_id', e.target.value)}>
                  <option value="">Seleccionar bus…</option>
                  {buses.map(b => <option key={b.id} value={b.id}>{b.numero_placa} — {b.modelo ?? ''}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-xs font-display uppercase tracking-wide mb-1" style={{ color: 'var(--text-muted)' }}>
                  Estación * <span style={{ color: 'var(--text-subtle)', textTransform: 'none', letterSpacing: 0, fontSize: '0.65rem' }}>(agrupadas por línea)</span>
                </label>
                <select className="input-dark w-full" required value={formData.estacion_id}
                  onChange={e => handleEstacionChange(e.target.value)}>
                  <option value="">Seleccionar estación…</option>

                  {/* Estaciones agrupadas por línea en orden */}
                  {lineasConEstaciones.map(({ linea, estaciones: ests }) => (
                    <optgroup key={linea.id} label={`── Línea ${linea.numero} · ${linea.nombre}`}>
                      {ests
                        .sort((a, b) => a.orden_secuencia - b.orden_secuencia)
                        .map(le => {
                          const est = le.estacion || {}
                          return (
                            <option key={est.id} value={est.id}>
                              {le.orden_secuencia}. {est.nombre} · Z.{est.zona}
                            </option>
                          )
                        })}
                    </optgroup>
                  ))}

                  {/* Estaciones sin línea (transbordo) */}
                  {(() => {
                    const idsEnLineas = new Set(
                      lineasConEstaciones.flatMap(({ estaciones: ests }) =>
                        ests.map(le => le.estacion?.id || le.estacion_id)
                      )
                    )
                    const sinLinea = estaciones.filter(e => !idsEnLineas.has(e.id))
                    return sinLinea.length > 0 ? (
                      <optgroup label="── Sin línea asignada (Transbordo)">
                        {sinLinea.map(e => (
                          <option key={e.id} value={e.id}>{e.nombre} · Z.{e.zona}</option>
                        ))}
                      </optgroup>
                    ) : null
                  })()}
                </select>
              </div>

              <div>
                <label className="block text-xs font-display uppercase tracking-wide mb-1" style={{ color: 'var(--text-muted)' }}>
                  Línea
                  <span style={{ color: 'var(--accent-green)', textTransform: 'none', letterSpacing: 0, fontSize: '0.65rem', marginLeft: 6 }}>
                    (se asigna automáticamente al elegir estación)
                  </span>
                </label>
                <select className="input-dark w-full" value={formData.linea_id}
                  onChange={e => field('linea_id', e.target.value)}>
                  <option value="">Sin asignar</option>
                  {lineas.map(l => <option key={l.id} value={l.id}>Línea {l.numero} — {l.nombre}</option>)}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-display uppercase tracking-wide mb-1" style={{ color: 'var(--text-muted)' }}>Orden *</label>
                  <input className="input-dark w-full" type="number" min="1" required
                    value={formData.orden_visita} onChange={e => field('orden_visita', e.target.value)} />
                </div>
                <div>
                  <label className="block text-xs font-display uppercase tracking-wide mb-1" style={{ color: 'var(--text-muted)' }}>Pasajeros</label>
                  <input className="input-dark w-full" type="number" min="0"
                    value={formData.pasajeros_registrados} onChange={e => field('pasajeros_registrados', e.target.value)} />
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button type="submit"
                  className="flex-1 py-2 rounded font-display font-semibold text-xs uppercase tracking-wide"
                  style={{ background: editando ? 'var(--accent-amber)' : 'var(--accent-green)', color: '#07080a' }}>
                  {editando ? 'Guardar Cambios' : 'Registrar Visita'}
                </button>
                <button type="button" onClick={() => { setShowForm(false); setEditando(null) }}
                  className="px-4 py-2 rounded font-display text-xs uppercase tracking-wide"
                  style={{ border: '1px solid var(--bg-border)', color: 'var(--text-muted)' }}>
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Tabla */}
      <div className="rounded-lg overflow-hidden" style={{ background: 'var(--bg-surface)', border: '1px solid var(--bg-border)' }}>
        <div className="px-4 py-3 flex items-center justify-between"
          style={{ borderBottom: '1px solid var(--bg-border)', background: 'var(--bg-elevated)' }}>
          <p className="font-display font-semibold text-xs uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
            {recorridos.length} registros
          </p>
          {canAdmin && recorridos.length > 0 && (
            <p className="font-body text-xs" style={{ color: 'var(--text-subtle)' }}>
              Como ADMIN puedes editar o eliminar cualquier recorrido
            </p>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr style={{ background: 'var(--bg-elevated)', borderBottom: '1px solid var(--bg-border)' }}>
                {columnas.map(h => (
                  <th key={h} className="text-left px-4 py-3 font-display font-semibold uppercase tracking-widest whitespace-nowrap"
                    style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {recorridos.map(r => (
                <tr key={r.id} style={{ borderBottom: '1px solid var(--bg-border)' }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-elevated)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>

                  <td className="px-4 py-3 font-mono font-medium"
                    style={{ color: 'var(--accent-amber)', fontFamily: '"JetBrains Mono", monospace', fontSize: '0.8125rem' }}>
                    {r.bus?.numero_placa}
                  </td>

                  <td className="px-4 py-3 font-body" style={{ color: 'var(--text-primary)' }}>
                    {r.estacion?.nombre}
                    <span className="ml-1.5 text-xs" style={{ color: 'var(--text-subtle)' }}>Z.{r.estacion?.zona}</span>
                  </td>

                  <td className="px-4 py-3">
                    {r.linea
                      ? <span className="badge" style={{ background: 'rgba(245,158,11,0.1)', color: 'var(--accent-amber)', border: '1px solid rgba(245,158,11,0.2)', fontSize: '0.6rem' }}>L{r.linea.numero}</span>
                      : <span style={{ color: 'var(--text-subtle)', fontSize: '0.75rem' }}>—</span>}
                  </td>

                  <td className="px-4 py-3 font-mono tabular-nums text-center"
                    style={{ color: 'var(--text-muted)', fontFamily: '"JetBrains Mono", monospace', fontSize: '0.8125rem' }}>
                    #{r.orden_visita}
                  </td>

                  <td className="px-4 py-3 font-body text-xs" style={{ color: 'var(--text-muted)' }}>
                    {r.fecha_visita ? new Date(r.fecha_visita).toLocaleDateString('es-GT') : '—'}
                  </td>

                  <td className="px-4 py-3 font-body text-xs" style={{ color: 'var(--text-muted)' }}>
                    {fmt(r.hora_llegada)}
                  </td>

                  <td className="px-4 py-3 font-mono tabular-nums"
                    style={{ color: 'var(--accent-green)', fontFamily: '"JetBrains Mono", monospace', fontSize: '0.8125rem' }}>
                    {r.pasajeros_registrados}
                  </td>

                  {/* Acciones — solo ADMIN */}
                  {canAdmin && (
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => openEditar(r)}
                          className="px-2.5 py-1 rounded font-display font-semibold text-xs uppercase tracking-wide transition-all"
                          style={{ background: 'rgba(245,158,11,0.1)', color: 'var(--accent-amber)', border: '1px solid rgba(245,158,11,0.25)' }}
                          onMouseEnter={e => e.currentTarget.style.background = 'rgba(245,158,11,0.2)'}
                          onMouseLeave={e => e.currentTarget.style.background = 'rgba(245,158,11,0.1)'}
                        >
                          Editar
                        </button>
                        <button
                          onClick={() => handleEliminar(r)}
                          className="px-2.5 py-1 rounded font-display font-semibold text-xs uppercase tracking-wide transition-all"
                          style={{ background: 'rgba(239,68,68,0.1)', color: 'var(--accent-red)', border: '1px solid rgba(239,68,68,0.25)' }}
                          onMouseEnter={e => e.currentTarget.style.background = 'rgba(239,68,68,0.2)'}
                          onMouseLeave={e => e.currentTarget.style.background = 'rgba(239,68,68,0.1)'}
                        >
                          Eliminar
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>

          {recorridos.length === 0 && (
            <div className="py-12 text-center">
              <p className="font-display text-xs uppercase tracking-widest" style={{ color: 'var(--text-subtle)' }}>
                Sin recorridos registrados
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
