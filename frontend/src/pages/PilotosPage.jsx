import { useState, useEffect } from 'react'
import LoadingSpinner from '../components/LoadingSpinner'
import { pilotosAPI, busesAPI } from '../services/api'
import { useAuth } from '../context/AuthContext'

export default function PilotosPage() {
  const { isSupervisor } = useAuth()
  const [pilotos, setPilotos] = useState([])
  const [buses, setBuses] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [msg, setMsg] = useState('')
  const [assignModal, setAssignModal] = useState(null) // { id, nombre, currentBusId, selectedBusId }
  const [formData, setFormData] = useState({
    nombres: '', apellidos: '', dpi: '', fecha_nacimiento: '', telefono: '', email: '',
    historial: [{ nivel: 'DIVERSIFICADO', institucion: '', titulo: '', anio_graduacion: '' }],
    direccion: { calle: '', zona: '', municipio: 'Guatemala', departamento: 'Guatemala', telefono_residencia: '' }
  })

  const fetchAll = () => Promise.all([pilotosAPI.getAll(), busesAPI.getAll()])
    .then(([pRes, bRes]) => { setPilotos(pRes.data); setBuses(bRes.data) })
    .catch(console.error)

  useEffect(() => {
    fetchAll().finally(() => setLoading(false))
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      await pilotosAPI.create(formData)
      setMsg('Piloto registrado exitosamente')
      setShowForm(false)
      fetchAll()
    } catch (err) {
      setMsg('Error: ' + (err.response?.data?.error || err.message))
    }
  }

  const handleAssignBus = async () => {
    if (!assignModal) return
    try {
      await pilotosAPI.assignBus(assignModal.id, assignModal.selectedBusId || null)
      setMsg('Bus asignado correctamente')
      setAssignModal(null)
      fetchAll()
    } catch (err) {
      setMsg('Error: ' + (err.response?.data?.error || err.message))
    }
  }

  const handleToggleEstado = async (id, estadoActual) => {
    const nuevoEstado = estadoActual === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO'
    try {
      await pilotosAPI.updateEstado(id, nuevoEstado)
      setPilotos(prev => prev.map(p => p.id === id ? { ...p, estado: nuevoEstado } : p))
    } catch (err) {
      setMsg('Error: ' + (err.response?.data?.error || err.message))
    }
  }

  const addHistorial = () => setFormData({
    ...formData,
    historial: [...formData.historial, { nivel: 'UNIVERSITARIO', institucion: '', titulo: '', anio_graduacion: '' }]
  })

  if (loading) return <LoadingSpinner text="Cargando pilotos..." />

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <p className="font-display font-semibold uppercase tracking-widest text-xs mb-1" style={{ color: 'var(--accent-amber)' }}>
            Personal
          </p>
          <h1 className="page-title">
            Gestión de Pilotos
            <span className="font-mono ml-3 text-base font-medium" style={{ color: 'var(--text-muted)', fontFamily: '"JetBrains Mono", monospace' }}>
              [{pilotos.length}]
            </span>
          </h1>
        </div>
        {isSupervisor() && (
          <button onClick={() => setShowForm(!showForm)} className="btn-primary">
            + Registrar Piloto
          </button>
        )}
      </div>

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
        <div className="rounded-lg p-5 animate-fade-up" style={{ background: 'var(--bg-surface)', border: '1px solid var(--bg-border)' }}>
          <p className="font-display font-semibold uppercase tracking-widest text-xs mb-4" style={{ color: 'var(--text-muted)' }}>
            Nuevo Piloto
          </p>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[['Nombres *', 'nombres', 'text'], ['Apellidos *', 'apellidos', 'text'], ['DPI *', 'dpi', 'text'],
                ['Fecha Nacimiento', 'fecha_nacimiento', 'date'], ['Teléfono', 'telefono', 'tel'], ['Email', 'email', 'email']
              ].map(([label, field, type]) => (
                <div key={field}>
                  <label className="label-dark">{label}</label>
                  <input type={type} required={label.includes('*')} value={formData[field]}
                    onChange={e => setFormData({ ...formData, [field]: e.target.value })} className="input-dark" />
                </div>
              ))}
            </div>

            <div>
              <p className="font-display font-semibold uppercase tracking-widest text-xs mb-3" style={{ color: 'var(--text-muted)' }}>
                Datos de Residencia
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[['Calle/Dirección', 'calle'], ['Zona', 'zona'], ['Municipio', 'municipio'], ['Departamento', 'departamento'], ['Teléfono Residencia', 'telefono_residencia']].map(([label, field]) => (
                  <div key={field}>
                    <label className="label-dark">{label}</label>
                    <input value={formData.direccion[field]}
                      onChange={e => setFormData({ ...formData, direccion: { ...formData.direccion, [field]: e.target.value } })}
                      className="input-dark" />
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-3">
                <p className="font-display font-semibold uppercase tracking-widest text-xs" style={{ color: 'var(--text-muted)' }}>
                  Historial Educativo
                </p>
                <button type="button" onClick={addHistorial} className="font-display text-xs uppercase tracking-wider" style={{ color: 'var(--accent-amber)' }}>
                  + Agregar nivel
                </button>
              </div>
              <div className="space-y-2">
                {formData.historial.map((h, i) => (
                  <div key={i} className="grid grid-cols-2 md:grid-cols-4 gap-3 p-3 rounded" style={{ background: 'var(--bg-base)', border: '1px solid var(--bg-border)' }}>
                    <div>
                      <label className="label-dark">Nivel</label>
                      <select value={h.nivel}
                        onChange={e => { const hist = [...formData.historial]; hist[i] = { ...hist[i], nivel: e.target.value }; setFormData({ ...formData, historial: hist }) }}
                        className="input-dark">
                        {['PRIMARIA', 'BASICO', 'DIVERSIFICADO', 'UNIVERSITARIO', 'POSTGRADO'].map(n => <option key={n} value={n}>{n}</option>)}
                      </select>
                    </div>
                    {[['Institución', 'institucion'], ['Título', 'titulo'], ['Año', 'anio_graduacion']].map(([label, field]) => (
                      <div key={field}>
                        <label className="label-dark">{label}</label>
                        <input value={h[field]}
                          onChange={e => { const hist = [...formData.historial]; hist[i] = { ...hist[i], [field]: e.target.value }; setFormData({ ...formData, historial: hist }) }}
                          className="input-dark" />
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>

            <div className="flex gap-2 pt-1">
              <button type="submit" className="btn-primary">Registrar</button>
              <button type="button" onClick={() => setShowForm(false)} className="btn-ghost">Cancelar</button>
            </div>
          </form>
        </div>
      )}

      {/* Tabla */}
      <div className="rounded-lg overflow-hidden" style={{ background: 'var(--bg-surface)', border: '1px solid var(--bg-border)' }}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr style={{ background: 'var(--bg-elevated)', borderBottom: '1px solid var(--bg-border)' }}>
                {['Piloto', 'DPI', 'Teléfono', 'Bus Asignado', 'Estado', 'Historial', 'Acciones'].map(h => (
                  <th key={h} className="text-left px-4 py-3 font-display font-semibold uppercase tracking-widest whitespace-nowrap" style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pilotos.map(piloto => (
                <tr
                  key={piloto.id}
                  style={{ borderBottom: '1px solid var(--bg-border)' }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-elevated)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                >
                  <td className="px-4 py-3 font-body font-medium" style={{ color: 'var(--text-primary)' }}>
                    {piloto.nombres} {piloto.apellidos}
                  </td>
                  <td className="px-4 py-3" style={{ color: 'var(--text-muted)', fontFamily: '"JetBrains Mono", monospace', fontSize: '0.75rem' }}>
                    {piloto.dpi}
                  </td>
                  <td className="px-4 py-3 font-body text-sm" style={{ color: 'var(--text-muted)' }}>
                    {piloto.telefono || '—'}
                  </td>
                  <td className="px-4 py-3">
                    {piloto.bus ? (
                      <span className="badge" style={{ background: 'rgba(6,182,212,0.1)', color: 'var(--accent-cyan)', border: '1px solid rgba(6,182,212,0.2)', fontFamily: '"JetBrains Mono", monospace', fontSize: '0.7rem' }}>
                        {piloto.bus.numero_placa}
                      </span>
                    ) : (
                      <span style={{ color: 'var(--text-subtle)', fontSize: '0.75rem' }}>Sin asignar</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className="badge" style={piloto.estado === 'ACTIVO'
                      ? { background: 'rgba(34,197,94,0.1)', color: 'var(--accent-green)', border: '1px solid rgba(34,197,94,0.2)', fontSize: '0.6rem' }
                      : { background: 'var(--bg-elevated)', color: 'var(--text-subtle)', border: '1px solid var(--bg-border)', fontSize: '0.6rem' }
                    }>
                      {piloto.estado}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-body" style={{ color: 'var(--text-subtle)', fontSize: '0.75rem' }}>
                    {piloto.historial_educativo?.length ?? 0} nivel(es)
                  </td>
                  <td className="px-4 py-3">
                    {isSupervisor() ? (
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => setAssignModal({ id: piloto.id, nombre: `${piloto.nombres} ${piloto.apellidos}`, currentBusId: piloto.bus_id, selectedBusId: piloto.bus_id ?? '' })}
                          className="font-display text-xs uppercase tracking-wider transition-colors"
                          style={{ color: 'var(--accent-cyan)' }}
                        >
                          Bus
                        </button>
                        <button
                          onClick={() => handleToggleEstado(piloto.id, piloto.estado)}
                          className="font-display text-xs uppercase tracking-wider transition-colors"
                          style={{ color: piloto.estado === 'ACTIVO' ? 'var(--accent-red)' : 'var(--accent-green)' }}
                        >
                          {piloto.estado === 'ACTIVO' ? 'Desactivar' : 'Activar'}
                        </button>
                      </div>
                    ) : (
                      <span style={{ color: 'var(--text-subtle)', fontSize: '0.75rem' }}>—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal asignar bus */}
      {assignModal && (
        <div
          className="fixed inset-0 flex items-center justify-center z-50"
          style={{ background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(4px)' }}
        >
          <div
            className="rounded-lg p-6 w-96 space-y-4 animate-fade-up"
            style={{ background: 'var(--bg-elevated)', border: '1px solid var(--bg-border)' }}
          >
            <div>
              <p className="font-display font-semibold uppercase tracking-widest text-xs" style={{ color: 'var(--text-muted)' }}>
                Asignar Bus
              </p>
              <p className="font-body text-sm mt-1" style={{ color: 'var(--text-primary)' }}>
                {assignModal.nombre}
              </p>
            </div>
            <div>
              <label className="label-dark">Bus a asignar</label>
              <select
                value={assignModal.selectedBusId ?? ''}
                onChange={e => setAssignModal({ ...assignModal, selectedBusId: e.target.value })}
                className="input-dark"
              >
                <option value="">— Sin bus (desasignar) —</option>
                {buses
                  .filter(b => !b.piloto || b.id === assignModal.currentBusId)
                  .map(b => (
                    <option key={b.id} value={b.id}>
                      {b.numero_placa} — {b.modelo || 'Sin modelo'} {b.linea ? `(L${b.linea.numero})` : ''}
                    </option>
                  ))
                }
              </select>
              <p className="font-body text-xs mt-1.5" style={{ color: 'var(--text-subtle)' }}>
                Solo se muestran buses sin piloto asignado.
              </p>
            </div>
            <div className="flex gap-2 pt-1">
              <button onClick={handleAssignBus} className="btn-primary flex-1 justify-center">
                Guardar
              </button>
              <button onClick={() => setAssignModal(null)} className="btn-ghost flex-1 justify-center">
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
