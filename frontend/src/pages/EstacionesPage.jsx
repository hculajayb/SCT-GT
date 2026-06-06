import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import LoadingSpinner from '../components/LoadingSpinner'
import { estacionesAPI, lineasAPI, municipalidadesAPI } from '../services/api'
import { useAuth } from '../context/AuthContext'

const LINE_COLORS = {
  1: '#60a5fa', 2: '#f87171', 6: '#4ade80',
  7: '#fb923c', 12: '#c084fc', 13: '#2dd4bf', 18: '#facc15',
}

const FORM_INIT = {
  nombre: '', zona: '', direccion: '', capacidad_max_pasajeros: 200,
  tiene_parqueo: false, municipalidad_id: '', latitud: '', longitud: '',
}

export default function EstacionesPage() {
  const { isSupervisor, isAdmin } = useAuth()
  const canWrite = isSupervisor?.() || isAdmin?.()

  const [lineas, setLineas]                 = useState([])   // líneas con sus estaciones
  const [estByLinea, setEstByLinea]         = useState({})   // lineaId → [LineaEstacion...]
  const [todasEstaciones, setTodasEstaciones] = useState([]) // todas para el form
  const [municipalidades, setMunicipalidades] = useState([])
  const [loading, setLoading]               = useState(true)
  const [busqueda, setBusqueda]             = useState('')
  const [showForm, setShowForm]             = useState(false)
  const [editando, setEditando]             = useState(null)
  const [formData, setFormData]             = useState(FORM_INIT)
  const [msg, setMsg]                       = useState('')
  const [msgType, setMsgType]               = useState('ok')
  const [lineaAbierta, setLineaAbierta]     = useState(null) // acordeón

  const fetchData = async () => {
    const [lRes, eRes, mRes] = await Promise.all([
      lineasAPI.getAll(),
      estacionesAPI.getAll(),
      municipalidadesAPI.getAll(),
    ])
    const lns = lRes.data
    setLineas(lns)
    setTodasEstaciones(eRes.data)
    setMunicipalidades(mRes.data)

    // Estaciones de cada línea en orden
    const byLinea = {}
    await Promise.all(
      lns.map(l => lineasAPI.getEstaciones(l.id).then(r => { byLinea[l.id] = r.data }))
    )
    setEstByLinea(byLinea)
  }

  useEffect(() => {
    fetchData().catch(console.error).finally(() => setLoading(false))
  }, [])

  const notify = (text, type = 'ok') => {
    setMsg(text); setMsgType(type)
    setTimeout(() => setMsg(''), 4000)
  }

  const openCrear = () => { setEditando(null); setFormData(FORM_INIT); setShowForm(true) }
  const openEditar = (est) => {
    // est puede ser LineaEstacion {id, estacion: {...}} o Estacion directa {id, nombre, ...}
    // Siempre usar el ID de la Estacion, no el de LineaEstacion
    const e = est.estacion || est
    setEditando(e.id)
    setFormData({
      nombre: e.nombre, zona: e.zona, direccion: e.direccion ?? '',
      capacidad_max_pasajeros: e.capacidad_max_pasajeros,
      tiene_parqueo: e.tiene_parqueo, municipalidad_id: e.municipalidad_id,
      latitud: e.latitud ?? '', longitud: e.longitud ?? '',
    })
    setShowForm(true)
  }

  const handleSubmit = async (ev) => {
    ev.preventDefault()
    // Validar coords si se ingresaron
    if (formData.latitud || formData.longitud) {
      const lat = parseFloat(formData.latitud)
      const lng = parseFloat(formData.longitud)
      if (isNaN(lat) || isNaN(lng) || lat < 13 || lat > 18 || lng < -93 || lng > -88) {
        notify('Coordenadas inválidas. Latitud debe ser ~14.6, Longitud ~-90.5 (incluye el punto decimal)', 'error')
        return
      }
    }
    try {
      if (editando) {
        await estacionesAPI.update(editando, formData)
        notify('Estación actualizada')
      } else {
        await estacionesAPI.create(formData)
        notify('Estación registrada')
      }
      setShowForm(false)
      setLoading(true)
      await fetchData()
    } catch (err) {
      notify('Error: ' + (err.response?.data?.error || err.message), 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleEliminar = async (est) => {
    const e = est.estacion || est
    const nombre = e.nombre
    const id = e.id   // siempre ID de Estacion, no LineaEstacion
    if (!window.confirm(`¿Eliminar "${nombre}"?`)) return
    try {
      await estacionesAPI.remove(id)
      notify('Estación eliminada')
      setLoading(true)
      await fetchData()
    } catch (err) {
      notify('Error: ' + (err.response?.data?.error || err.message), 'error')
    } finally {
      setLoading(false)
    }
  }

  const field = (k, v) => setFormData(p => ({ ...p, [k]: v }))

  // Estaciones sin línea asignada (transbordo)
  const idsEnLineas = new Set(
    Object.values(estByLinea).flat().map(le => le.estacion?.id || le.estacion_id)
  )
  const sinLinea = todasEstaciones.filter(e =>
    !idsEnLineas.has(e.id) &&
    (busqueda === '' || e.nombre.toLowerCase().includes(busqueda.toLowerCase()) || String(e.zona).includes(busqueda))
  )

  if (loading) return <LoadingSpinner text="Cargando estaciones..." />

  return (
    <div className="space-y-6 animate-fade-up">

      {/* Header */}
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <p className="font-display font-semibold uppercase tracking-widest text-xs mb-1" style={{ color: 'var(--accent-cyan)' }}>
            Infraestructura
          </p>
          <h1 className="page-title">
            Estaciones
            <span className="font-mono ml-3 text-base font-medium" style={{ color: 'var(--text-muted)', fontFamily: '"JetBrains Mono", monospace' }}>
              [{todasEstaciones.length}]
            </span>
          </h1>
        </div>
        <div className="flex gap-2 items-center">
          <input type="text" placeholder="Buscar estación o zona…" value={busqueda}
            onChange={e => setBusqueda(e.target.value)} className="input-dark w-52" />
          {canWrite && (
            <button onClick={openCrear}
              className="px-4 py-2 rounded font-display font-semibold text-xs uppercase tracking-wide whitespace-nowrap"
              style={{ background: 'var(--accent-cyan)', color: '#07080a' }}>
              + Nueva Estación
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

      {/* Modal formulario */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.7)' }}
          onClick={e => e.target === e.currentTarget && setShowForm(false)}>
          <div className="w-full max-w-lg rounded-xl p-6 space-y-4 overflow-y-auto"
            style={{ background: 'var(--bg-surface)', border: '1px solid var(--bg-border)', maxHeight: '90vh' }}>
            <h2 className="font-display font-bold text-lg uppercase tracking-wide" style={{ color: 'var(--text-primary)' }}>
              {editando ? 'Editar Estación' : 'Nueva Estación'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-display uppercase tracking-wide mb-1" style={{ color: 'var(--text-muted)' }}>Nombre *</label>
                <input className="input-dark w-full" required value={formData.nombre} onChange={e => field('nombre', e.target.value)} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-display uppercase tracking-wide mb-1" style={{ color: 'var(--text-muted)' }}>Zona *</label>
                  <input className="input-dark w-full" type="number" min="1" max="25" required value={formData.zona} onChange={e => field('zona', e.target.value)} />
                </div>
                <div>
                  <label className="block text-xs font-display uppercase tracking-wide mb-1" style={{ color: 'var(--text-muted)' }}>Capacidad</label>
                  <input className="input-dark w-full" type="number" min="1" value={formData.capacidad_max_pasajeros} onChange={e => field('capacidad_max_pasajeros', e.target.value)} />
                </div>
              </div>
              <div>
                <label className="block text-xs font-display uppercase tracking-wide mb-1" style={{ color: 'var(--text-muted)' }}>Dirección</label>
                <input className="input-dark w-full" value={formData.direccion} onChange={e => field('direccion', e.target.value)} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-display uppercase tracking-wide mb-1" style={{ color: 'var(--text-muted)' }}>Municipalidad *</label>
                  <select className="input-dark w-full" required value={formData.municipalidad_id} onChange={e => field('municipalidad_id', e.target.value)}>
                    <option value="">Seleccionar…</option>
                    {municipalidades.map(m => <option key={m.id} value={m.id}>{m.nombre}</option>)}
                  </select>
                </div>
                <div className="flex items-end pb-1">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={formData.tiene_parqueo} onChange={e => field('tiene_parqueo', e.target.checked)} />
                    <span className="text-xs font-display uppercase tracking-wide" style={{ color: 'var(--text-muted)' }}>Tiene Parqueo</span>
                  </label>
                </div>
              </div>

              {/* Coordenadas GPS */}
              <div className="rounded-lg p-3 space-y-2" style={{ background: 'rgba(34,197,94,0.05)', border: '1px solid rgba(34,197,94,0.2)' }}>
                <p className="text-xs font-display uppercase tracking-wide" style={{ color: 'var(--accent-green)' }}>
                  📍 Coordenadas GPS — módulo En Vivo
                </p>
                <p className="text-xs" style={{ color: 'var(--text-subtle)' }}>
                  Ejemplo correcto: Latitud <b>14.6422</b> · Longitud <b>-90.5139</b> (con punto decimal)
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-display uppercase tracking-wide mb-1" style={{ color: 'var(--text-muted)' }}>Latitud (13–18)</label>
                    <input className="input-dark w-full" type="number" step="0.000001"
                      min="13" max="18" placeholder="14.6422"
                      value={formData.latitud} onChange={e => field('latitud', e.target.value)} />
                  </div>
                  <div>
                    <label className="block text-xs font-display uppercase tracking-wide mb-1" style={{ color: 'var(--text-muted)' }}>Longitud (-93 a -88)</label>
                    <input className="input-dark w-full" type="number" step="0.000001"
                      min="-93" max="-88" placeholder="-90.5139"
                      value={formData.longitud} onChange={e => field('longitud', e.target.value)} />
                  </div>
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button type="submit" className="flex-1 py-2 rounded font-display font-semibold text-xs uppercase tracking-wide"
                  style={{ background: 'var(--accent-cyan)', color: '#07080a' }}>
                  {editando ? 'Guardar Cambios' : 'Registrar'}
                </button>
                <button type="button" onClick={() => setShowForm(false)}
                  className="px-4 py-2 rounded font-display text-xs uppercase tracking-wide"
                  style={{ border: '1px solid var(--bg-border)', color: 'var(--text-muted)' }}>
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Estaciones agrupadas por línea ── */}
      <div className="space-y-3">
        {lineas.map(linea => {
          const color   = LINE_COLORS[linea.numero] || 'var(--accent-amber)'
          const ests    = (estByLinea[linea.id] || []).filter(le =>
            busqueda === '' ||
            le.estacion?.nombre?.toLowerCase().includes(busqueda.toLowerCase()) ||
            String(le.estacion?.zona).includes(busqueda)
          )
          if (busqueda && ests.length === 0) return null
          const abierta = lineaAbierta === linea.id

          return (
            <div key={linea.id} className="rounded-xl overflow-hidden"
              style={{ border: `1px solid ${color}33` }}>

              {/* Cabecera de la línea */}
              <button
                onClick={() => setLineaAbierta(abierta ? null : linea.id)}
                className="w-full flex items-center gap-4 px-5 py-3.5 transition-all"
                style={{ background: `${color}0d`, textAlign: 'left' }}>
                <div className="w-10 h-10 rounded-lg flex items-center justify-center font-mono font-bold text-lg flex-shrink-0"
                  style={{ background: `${color}22`, color, border: `2px solid ${color}44`, fontFamily: '"JetBrains Mono", monospace' }}>
                  {linea.numero}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-display font-semibold text-sm uppercase tracking-wide truncate" style={{ color: 'var(--text-primary)' }}>
                    {linea.nombre}
                  </p>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    {linea.origen} → {linea.destino}
                  </p>
                </div>
                <div className="flex items-center gap-4 flex-shrink-0">
                  <span className="font-mono text-sm font-bold" style={{ color, fontFamily: '"JetBrains Mono", monospace' }}>
                    {estByLinea[linea.id]?.length ?? 0} est.
                  </span>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>{abierta ? '▲' : '▼'}</span>
                </div>
              </button>

              {/* Tabla de estaciones de la línea */}
              {abierta && (
                <div className="overflow-x-auto" style={{ borderTop: `1px solid ${color}22` }}>
                  <table className="w-full text-sm">
                    <thead>
                      <tr style={{ background: 'var(--bg-elevated)', borderBottom: '1px solid var(--bg-border)' }}>
                        {['#', 'Estación', 'Zona', 'Dirección', 'GPS', 'Parqueo', 'Acciones'].map(h => (
                          <th key={h} className="text-left px-4 py-2.5 font-display font-semibold uppercase tracking-widest"
                            style={{ fontSize: '0.62rem', color: 'var(--text-muted)' }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {ests.map(le => {
                        const e = le.estacion || le
                        const tieneGPS = e.latitud && e.longitud
                        const gpsValido = tieneGPS && e.latitud > 13 && e.latitud < 18 && e.longitud > -93 && e.longitud < -88
                        return (
                          <tr key={e.id} style={{ borderBottom: '1px solid var(--bg-border)' }}
                            onMouseEnter={ev => ev.currentTarget.style.background = 'var(--bg-elevated)'}
                            onMouseLeave={ev => ev.currentTarget.style.background = 'transparent'}>
                            <td className="px-4 py-2.5">
                              <span className="font-mono text-xs font-bold" style={{ color, fontFamily: '"JetBrains Mono", monospace' }}>
                                {le.orden_secuencia}
                              </span>
                            </td>
                            <td className="px-4 py-2.5 font-body font-medium" style={{ color: 'var(--text-primary)' }}>{e.nombre}</td>
                            <td className="px-4 py-2.5">
                              <span className="badge" style={{ background: 'rgba(6,182,212,0.1)', color: 'var(--accent-cyan)', border: '1px solid rgba(6,182,212,0.2)', fontSize: '0.6rem' }}>
                                Z.{e.zona}
                              </span>
                            </td>
                            <td className="px-4 py-2.5 font-body text-xs max-w-[200px] truncate" style={{ color: 'var(--text-muted)' }}>
                              {e.direccion}
                            </td>
                            <td className="px-4 py-2.5">
                              {tieneGPS ? (
                                <span className="badge" title={`${e.latitud}, ${e.longitud}`}
                                  style={{ background: gpsValido ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)', color: gpsValido ? 'var(--accent-green)' : 'var(--accent-red)', border: `1px solid ${gpsValido ? 'rgba(34,197,94,0.2)' : 'rgba(239,68,68,0.2)'}`, fontSize: '0.6rem' }}>
                                  {gpsValido ? '📍 OK' : '⚠ INVÁLIDO'}
                                </span>
                              ) : (
                                <span style={{ color: 'var(--text-subtle)', fontSize: '0.7rem' }}>—</span>
                              )}
                            </td>
                            <td className="px-4 py-2.5">
                              {e.tiene_parqueo
                                ? <span className="badge" style={{ background: 'rgba(34,197,94,0.1)', color: 'var(--accent-green)', border: '1px solid rgba(34,197,94,0.2)', fontSize: '0.6rem' }}>Sí</span>
                                : <span style={{ color: 'var(--text-subtle)', fontSize: '0.75rem' }}>—</span>}
                            </td>
                            <td className="px-4 py-2.5">
                              <div className="flex items-center gap-2">
                                <Link to={`/estaciones/${e.id}`} className="font-display text-xs uppercase tracking-wider" style={{ color: 'var(--accent-amber)' }}>Ver</Link>
                                {canWrite && (
                                  <button onClick={() => openEditar(le)} className="font-display text-xs uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Editar</button>
                                )}
                                {isAdmin?.() && (
                                  <button onClick={() => handleEliminar(le)} className="font-display text-xs uppercase tracking-wider" style={{ color: 'var(--accent-red)' }}>×</button>
                                )}
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )
        })}

        {/* Estaciones de transbordo (sin línea) */}
        {sinLinea.length > 0 && (
          <div className="rounded-xl overflow-hidden" style={{ border: '1px solid var(--bg-border)' }}>
            <button
              onClick={() => setLineaAbierta(lineaAbierta === 'transbordo' ? null : 'transbordo')}
              className="w-full flex items-center gap-4 px-5 py-3.5 transition-all"
              style={{ background: 'var(--bg-elevated)', textAlign: 'left' }}>
              <div className="w-10 h-10 rounded-lg flex items-center justify-center font-mono font-bold text-sm flex-shrink-0"
                style={{ background: 'var(--bg-border)', color: 'var(--text-muted)', border: '2px solid var(--bg-border)', fontFamily: '"JetBrains Mono", monospace' }}>
                ↔
              </div>
              <div className="flex-1">
                <p className="font-display font-semibold text-sm uppercase tracking-wide" style={{ color: 'var(--text-primary)' }}>Estaciones de Transbordo</p>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Sin línea asignada · Puntos de conexión entre líneas</p>
              </div>
              <span className="font-mono text-sm font-bold" style={{ color: 'var(--text-muted)', fontFamily: '"JetBrains Mono", monospace' }}>
                {sinLinea.length} est.
              </span>
              <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>{lineaAbierta === 'transbordo' ? '▲' : '▼'}</span>
            </button>
            {lineaAbierta === 'transbordo' && (
              <div className="overflow-x-auto" style={{ borderTop: '1px solid var(--bg-border)' }}>
                <table className="w-full text-sm">
                  <thead>
                    <tr style={{ background: 'var(--bg-elevated)', borderBottom: '1px solid var(--bg-border)' }}>
                      {['Estación', 'Zona', 'Dirección', 'GPS', 'Acciones'].map(h => (
                        <th key={h} className="text-left px-4 py-2.5 font-display font-semibold uppercase tracking-widest"
                          style={{ fontSize: '0.62rem', color: 'var(--text-muted)' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {sinLinea.map(e => {
                      const tieneGPS = e.latitud && e.longitud
                      const gpsValido = tieneGPS && e.latitud > 13 && e.latitud < 18 && e.longitud > -93 && e.longitud < -88
                      return (
                        <tr key={e.id} style={{ borderBottom: '1px solid var(--bg-border)' }}
                          onMouseEnter={ev => ev.currentTarget.style.background = 'var(--bg-elevated)'}
                          onMouseLeave={ev => ev.currentTarget.style.background = 'transparent'}>
                          <td className="px-4 py-2.5 font-body font-medium" style={{ color: 'var(--text-primary)' }}>{e.nombre}</td>
                          <td className="px-4 py-2.5">
                            <span className="badge" style={{ background: 'rgba(6,182,212,0.1)', color: 'var(--accent-cyan)', border: '1px solid rgba(6,182,212,0.2)', fontSize: '0.6rem' }}>Z.{e.zona}</span>
                          </td>
                          <td className="px-4 py-2.5 text-xs max-w-[200px] truncate" style={{ color: 'var(--text-muted)' }}>{e.direccion}</td>
                          <td className="px-4 py-2.5">
                            {tieneGPS
                              ? <span className="badge" style={{ background: gpsValido ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)', color: gpsValido ? 'var(--accent-green)' : 'var(--accent-red)', border: `1px solid ${gpsValido ? 'rgba(34,197,94,0.2)' : 'rgba(239,68,68,0.2)'}`, fontSize: '0.6rem' }}>
                                  {gpsValido ? '📍 OK' : '⚠ INVÁLIDO'}
                                </span>
                              : <span style={{ color: 'var(--text-subtle)', fontSize: '0.7rem' }}>—</span>}
                          </td>
                          <td className="px-4 py-2.5">
                            <div className="flex items-center gap-2">
                              <Link to={`/estaciones/${e.id}`} className="font-display text-xs uppercase tracking-wider" style={{ color: 'var(--accent-amber)' }}>Ver</Link>
                              {canWrite && <button onClick={() => openEditar(e)} className="font-display text-xs uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Editar</button>}
                              {isAdmin?.() && <button onClick={() => handleEliminar(e)} className="font-display text-xs uppercase tracking-wider" style={{ color: 'var(--accent-red)' }}>×</button>}
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
