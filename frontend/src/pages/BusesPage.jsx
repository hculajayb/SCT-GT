import { useState, useEffect } from 'react'
import LoadingSpinner from '../components/LoadingSpinner'
import { busesAPI, lineasAPI, estacionesAPI } from '../services/api'
import { useAuth } from '../context/AuthContext'

const stateStyle = {
  ACTIVO:        { background: 'rgba(34,197,94,0.1)', color: 'var(--accent-green)', border: '1px solid rgba(34,197,94,0.2)' },
  INACTIVO:      { background: 'var(--bg-elevated)', color: 'var(--text-subtle)', border: '1px solid var(--bg-border)' },
  MANTENIMIENTO: { background: 'rgba(245,158,11,0.1)', color: 'var(--accent-amber)', border: '1px solid rgba(245,158,11,0.2)' },
}

export default function BusesPage() {
  const { isSupervisor, isOperador } = useAuth()
  const [buses, setBuses] = useState([])
  const [lineas, setLineas] = useState([])
  const [estaciones, setEstaciones] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState({ numero_placa: '', capacidad_max_pasajeros: 80, modelo: '', anio: 2020, linea_id: '', parqueo_id: '' })
  const [editPasajeros, setEditPasajeros] = useState(null)
  const [msg, setMsg] = useState('')

  const fetchBuses = () => busesAPI.getAll().then(r => setBuses(r.data)).catch(console.error)

  useEffect(() => {
    Promise.all([busesAPI.getAll(), lineasAPI.getAll(), estacionesAPI.getAll()])
      .then(([bRes, lRes, eRes]) => { setBuses(bRes.data); setLineas(lRes.data); setEstaciones(eRes.data) })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  const handleCreate = async (e) => {
    e.preventDefault()
    try {
      await busesAPI.create(formData)
      setMsg('Bus registrado exitosamente')
      setShowForm(false)
      fetchBuses()
    } catch (err) {
      setMsg('Error: ' + (err.response?.data?.error || err.message))
    }
  }

  const handleUpdatePasajeros = async () => {
    if (!editPasajeros) return
    try {
      await busesAPI.updatePasajeros(editPasajeros.busId, editPasajeros.value, editPasajeros.estacionId || undefined)
      setMsg('Pasajeros actualizados')
      setEditPasajeros(null)
      fetchBuses()
    } catch (err) {
      setMsg('Error: ' + (err.response?.data?.error || err.message))
    }
  }

  const handleEstado = async (busId, estado) => {
    try {
      await busesAPI.updateEstado(busId, estado)
      setBuses(prev => prev.map(b => b.id === busId ? { ...b, estado } : b))
    } catch (err) {
      setMsg('Error al cambiar estado: ' + (err.response?.data?.error || err.message))
    }
  }

  const handleLinea = async (busId, lineaId) => {
    try {
      await busesAPI.updateLinea(busId, lineaId || null)
      fetchBuses()
    } catch (err) {
      setMsg('Error al cambiar línea: ' + (err.response?.data?.error || err.message))
    }
  }

  if (loading) return <LoadingSpinner text="Cargando buses..." />

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <p className="font-display font-semibold uppercase tracking-widest text-xs mb-1" style={{ color: 'var(--accent-cyan)' }}>
            Flota
          </p>
          <h1 className="page-title">
            Gestión de Buses
            <span className="font-mono ml-3 text-base font-medium" style={{ color: 'var(--text-muted)', fontFamily: '"JetBrains Mono", monospace' }}>
              [{buses.length}]
            </span>
          </h1>
        </div>
        {isSupervisor() && (
          <button onClick={() => setShowForm(!showForm)} className="btn-primary">
            + Nuevo Bus
          </button>
        )}
      </div>

      {/* Toast */}
      {msg && (
        <div
          className="flex items-center justify-between px-4 py-3 rounded-lg text-sm font-body"
          style={{ background: 'var(--bg-elevated)', border: '1px solid var(--bg-border)', color: 'var(--text-primary)' }}
        >
          <span>{msg}</span>
          <button onClick={() => setMsg('')} className="ml-4 font-display text-xs uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
            Cerrar
          </button>
        </div>
      )}

      {/* Form — solo SUPERVISOR+ */}
      {showForm && isSupervisor() && (
        <div
          className="rounded-lg p-5 animate-fade-up"
          style={{ background: 'var(--bg-surface)', border: '1px solid var(--bg-border)' }}
        >
          <p className="font-display font-semibold uppercase tracking-widest text-xs mb-4" style={{ color: 'var(--text-muted)' }}>
            Registrar Nuevo Bus
          </p>
          <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="label-dark">Número de Placa *</label>
              <input required value={formData.numero_placa} onChange={e => setFormData({ ...formData, numero_placa: e.target.value })} className="input-dark" placeholder="P 123ABC" />
            </div>
            <div>
              <label className="label-dark">Capacidad Máx. *</label>
              <input required type="number" value={formData.capacidad_max_pasajeros} onChange={e => setFormData({ ...formData, capacidad_max_pasajeros: +e.target.value })} className="input-dark" />
            </div>
            <div>
              <label className="label-dark">Modelo</label>
              <input value={formData.modelo} onChange={e => setFormData({ ...formData, modelo: e.target.value })} className="input-dark" placeholder="Volvo B290R" />
            </div>
            <div>
              <label className="label-dark">Año</label>
              <input type="number" value={formData.anio} onChange={e => setFormData({ ...formData, anio: +e.target.value })} className="input-dark" />
            </div>
            <div>
              <label className="label-dark">Línea Asignada</label>
              <select value={formData.linea_id} onChange={e => setFormData({ ...formData, linea_id: e.target.value })} className="input-dark">
                <option value="">Sin línea</option>
                {lineas.map(l => <option key={l.id} value={l.id}>Línea {l.numero} — {l.nombre}</option>)}
              </select>
            </div>
            <div className="flex items-end gap-2">
              <button type="submit" className="btn-primary">Guardar</button>
              <button type="button" onClick={() => setShowForm(false)} className="btn-ghost">Cancelar</button>
            </div>
          </form>
        </div>
      )}

      {/* Table */}
      <div className="rounded-lg overflow-hidden" style={{ background: 'var(--bg-surface)', border: '1px solid var(--bg-border)' }}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr style={{ background: 'var(--bg-elevated)', borderBottom: '1px solid var(--bg-border)' }}>
                {['Placa', 'Modelo', 'Línea', 'Pasajeros', 'Estado', 'Parqueo', 'Piloto', 'Acciones'].map(h => (
                  <th key={h} className="text-left px-4 py-3 font-display font-semibold uppercase tracking-widest whitespace-nowrap" style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {buses.map(bus => {
                const pct = bus.capacidad_max_pasajeros > 0 ? Math.round((bus.pasajeros_actuales / bus.capacidad_max_pasajeros) * 100) : 0
                const barColor = pct >= 150 ? 'var(--accent-red)' : pct >= 75 ? 'var(--accent-amber)' : 'var(--accent-green)'
                return (
                  <tr
                    key={bus.id}
                    style={{ borderBottom: '1px solid var(--bg-border)' }}
                    onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-elevated)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                  >
                    <td className="px-4 py-3 font-medium" style={{ color: 'var(--text-primary)', fontFamily: '"JetBrains Mono", monospace', fontSize: '0.8125rem' }}>
                      {bus.numero_placa}
                    </td>
                    <td className="px-4 py-3 font-body" style={{ color: 'var(--text-muted)' }}>
                      {bus.modelo} {bus.anio}
                    </td>
                    {/* Línea — editable solo SUPERVISOR+ */}
                    <td className="px-4 py-3">
                      {isSupervisor() ? (
                        <select
                          value={bus.linea_id ?? ''}
                          onChange={e => handleLinea(bus.id, e.target.value)}
                          className="font-display font-semibold uppercase tracking-wide rounded px-2 py-1 text-xs transition-all"
                          style={{
                            background: bus.linea ? 'rgba(6,182,212,0.1)' : 'var(--bg-elevated)',
                            color: bus.linea ? 'var(--accent-cyan)' : 'var(--text-subtle)',
                            border: bus.linea ? '1px solid rgba(6,182,212,0.25)' : '1px solid var(--bg-border)',
                            cursor: 'pointer', outline: 'none',
                          }}
                        >
                          <option value="">Sin línea</option>
                          {lineas.map(l => <option key={l.id} value={l.id} style={{ background: 'var(--bg-elevated)', color: 'var(--text-primary)' }}>L{l.numero}</option>)}
                        </select>
                      ) : bus.linea ? (
                        <span className="badge" style={{ background: 'rgba(6,182,212,0.1)', color: 'var(--accent-cyan)', border: '1px solid rgba(6,182,212,0.25)', fontSize: '0.6rem' }}>
                          L{bus.linea.numero}
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-subtle)', fontSize: '0.75rem' }}>—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="font-mono tabular-nums text-xs" style={{ color: pct >= 75 ? 'var(--accent-red)' : 'var(--text-primary)', fontFamily: '"JetBrains Mono", monospace' }}>
                          {bus.pasajeros_actuales}/{bus.capacidad_max_pasajeros}
                        </span>
                        <div className="w-14 h-1 rounded-full overflow-hidden flex-shrink-0" style={{ background: 'var(--bg-border)' }}>
                          <div className="h-full rounded-full transition-all" style={{ width: `${Math.min(pct, 100)}%`, background: barColor }} />
                        </div>
                      </div>
                    </td>
                    {/* Estado — editable solo SUPERVISOR+ */}
                    <td className="px-4 py-3">
                      {isSupervisor() ? (
                        <select
                          value={bus.estado}
                          onChange={e => handleEstado(bus.id, e.target.value)}
                          className="font-display font-semibold uppercase tracking-wide rounded px-2 py-1 text-xs transition-all"
                          style={{
                            ...(stateStyle[bus.estado] || stateStyle.INACTIVO),
                            cursor: 'pointer', outline: 'none', fontSize: '0.6rem',
                          }}
                        >
                          {['ACTIVO', 'INACTIVO', 'MANTENIMIENTO'].map(s => (
                            <option key={s} value={s} style={{ background: 'var(--bg-elevated)', color: 'var(--text-primary)' }}>{s}</option>
                          ))}
                        </select>
                      ) : (
                        <span className="badge" style={{ ...(stateStyle[bus.estado] || stateStyle.INACTIVO), fontSize: '0.6rem' }}>
                          {bus.estado}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-body text-xs" style={{ color: 'var(--text-subtle)' }}>
                      {bus.parqueo?.nombre || '—'}
                    </td>
                    <td className="px-4 py-3 font-body text-xs" style={{ color: 'var(--text-muted)' }}>
                      {bus.piloto
                        ? `${bus.piloto.nombres} ${bus.piloto.apellidos}`
                        : <span style={{ color: 'var(--text-subtle)' }}>Sin piloto</span>
                      }
                    </td>
                    <td className="px-4 py-3">
                      {isOperador() && (
                        <button
                          onClick={() => setEditPasajeros({ busId: bus.id, value: bus.pasajeros_actuales, estacionId: '' })}
                          className="font-display text-xs uppercase tracking-wider transition-colors"
                          style={{ color: 'var(--accent-amber)' }}
                        >
                          Pasajeros
                        </button>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal actualizar pasajeros */}
      {editPasajeros && (
        <div
          className="fixed inset-0 flex items-center justify-center z-50"
          style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)' }}
        >
          <div
            className="rounded-lg p-6 w-80 space-y-4 animate-fade-up"
            style={{ background: 'var(--bg-elevated)', border: '1px solid var(--bg-border)' }}
          >
            <p className="font-display font-semibold uppercase tracking-widest text-xs" style={{ color: 'var(--text-muted)' }}>
              Actualizar Pasajeros
            </p>
            <div>
              <label className="label-dark">Número de pasajeros</label>
              <input
                type="number" min="0"
                value={editPasajeros.value}
                onChange={e => setEditPasajeros({ ...editPasajeros, value: +e.target.value })}
                className="input-dark"
                autoFocus
              />
            </div>
            <div>
              <label className="label-dark">Estación actual (opcional)</label>
              <select
                value={editPasajeros.estacionId}
                onChange={e => setEditPasajeros({ ...editPasajeros, estacionId: e.target.value })}
                className="input-dark"
              >
                <option value="">— Sin estación —</option>
                {estaciones.map(est => (
                  <option key={est.id} value={est.id}>{est.nombre} (Z.{est.zona})</option>
                ))}
              </select>
            </div>
            <div className="flex gap-2 pt-1">
              <button onClick={handleUpdatePasajeros} className="btn-primary flex-1 justify-center">
                Actualizar
              </button>
              <button onClick={() => setEditPasajeros(null)} className="btn-ghost flex-1 justify-center">
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
