import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import LoadingSpinner from '../components/LoadingSpinner'
import { lineasAPI, municipalidadesAPI } from '../services/api'
import { useAuth } from '../context/AuthContext'

const LINE_ACCENTS = {
  1:  { color: '#60a5fa', dim: 'rgba(96,165,250,0.12)',  border: 'rgba(96,165,250,0.25)'  },
  2:  { color: '#f87171', dim: 'rgba(248,113,113,0.12)', border: 'rgba(248,113,113,0.25)' },
  6:  { color: '#4ade80', dim: 'rgba(74,222,128,0.12)',  border: 'rgba(74,222,128,0.25)'  },
  7:  { color: '#fb923c', dim: 'rgba(251,146,60,0.12)',  border: 'rgba(251,146,60,0.25)'  },
  12: { color: '#c084fc', dim: 'rgba(192,132,252,0.12)', border: 'rgba(192,132,252,0.25)' },
  13: { color: '#2dd4bf', dim: 'rgba(45,212,191,0.12)',  border: 'rgba(45,212,191,0.25)'  },
  18: { color: '#facc15', dim: 'rgba(250,204,21,0.12)',  border: 'rgba(250,204,21,0.25)'  },
}
const DEFAULT_ACCENT = { color: 'var(--accent-amber)', dim: 'rgba(245,158,11,0.12)', border: 'rgba(245,158,11,0.25)' }

const FORM_INIT = { numero: '', nombre: '', origen: '', destino: '', distancia_total_km: '', municipalidad_id: '', activa: true }

export default function LineasPage() {
  const { isSupervisor, isAdmin } = useAuth()
  const canWrite = isSupervisor?.() || isAdmin?.()

  const [lineas, setLineas] = useState([])
  const [municipalidades, setMunicipalidades] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editando, setEditando] = useState(null)
  const [formData, setFormData] = useState(FORM_INIT)
  const [msg, setMsg] = useState('')
  const [msgType, setMsgType] = useState('ok')

  const fetchLineas = () => lineasAPI.getAll().then(r => setLineas(r.data)).catch(console.error)

  useEffect(() => {
    Promise.all([lineasAPI.getAll(), municipalidadesAPI.getAll()])
      .then(([lRes, mRes]) => { setLineas(lRes.data); setMunicipalidades(mRes.data) })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  const notify = (text, type = 'ok') => {
    setMsg(text); setMsgType(type)
    setTimeout(() => setMsg(''), 4000)
  }

  const openCrear = () => { setEditando(null); setFormData(FORM_INIT); setShowForm(true) }
  const openEditar = (linea) => {
    setEditando(linea.id)
    setFormData({
      numero: linea.numero,
      nombre: linea.nombre,
      origen: linea.origen,
      destino: linea.destino,
      distancia_total_km: linea.distancia_total_km ?? '',
      municipalidad_id: linea.municipalidad_id,
      activa: linea.activa,
    })
    setShowForm(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      if (editando) {
        await lineasAPI.update(editando, formData)
        notify('Línea actualizada exitosamente')
      } else {
        await lineasAPI.create(formData)
        notify('Línea registrada exitosamente')
      }
      setShowForm(false)
      fetchLineas()
    } catch (err) {
      notify('Error: ' + (err.response?.data?.error || err.message), 'error')
    }
  }

  const handleEliminar = async (linea) => {
    if (!window.confirm(`¿Eliminar la Línea ${linea.numero} — ${linea.nombre}? Esta acción no se puede deshacer.`)) return
    try {
      await lineasAPI.remove(linea.id)
      notify('Línea eliminada')
      fetchLineas()
    } catch (err) {
      notify('Error: ' + (err.response?.data?.error || err.message), 'error')
    }
  }

  const field = (k, v) => setFormData(p => ({ ...p, [k]: v }))

  if (loading) return <LoadingSpinner text="Cargando líneas..." />

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Header */}
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <p className="font-display font-semibold uppercase tracking-widest text-xs mb-1" style={{ color: 'var(--accent-amber)' }}>
            Red de Servicio
          </p>
          <h1 className="page-title">Líneas Transmetro</h1>
          <p className="page-subtitle">Ciudad de Guatemala · {lineas.length} líneas registradas</p>
        </div>
        {canWrite && (
          <button
            onClick={openCrear}
            className="px-4 py-2 rounded font-display font-semibold text-xs uppercase tracking-wide transition-all"
            style={{ background: 'var(--accent-amber)', color: '#07080a' }}
          >
            + Nueva Línea
          </button>
        )}
      </div>

      {/* Mensaje de estado */}
      {msg && (
        <div
          className="px-4 py-2 rounded text-sm font-body"
          style={{
            background: msgType === 'ok' ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)',
            color: msgType === 'ok' ? 'var(--accent-green)' : 'var(--accent-red)',
            border: `1px solid ${msgType === 'ok' ? 'rgba(34,197,94,0.2)' : 'rgba(239,68,68,0.2)'}`,
          }}
        >
          {msg}
        </div>
      )}

      {/* Formulario modal */}
      {showForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.7)' }}
          onClick={e => e.target === e.currentTarget && setShowForm(false)}
        >
          <div
            className="w-full max-w-lg rounded-xl p-6 space-y-5"
            style={{ background: 'var(--bg-surface)', border: '1px solid var(--bg-border)' }}
          >
            <h2 className="font-display font-bold text-lg uppercase tracking-wide" style={{ color: 'var(--text-primary)' }}>
              {editando ? 'Editar Línea' : 'Nueva Línea'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-display uppercase tracking-wide mb-1" style={{ color: 'var(--text-muted)' }}>Número *</label>
                  <input className="input-dark w-full" type="number" required value={formData.numero}
                    onChange={e => field('numero', e.target.value)} />
                </div>
                <div>
                  <label className="block text-xs font-display uppercase tracking-wide mb-1" style={{ color: 'var(--text-muted)' }}>Distancia (km)</label>
                  <input className="input-dark w-full" type="number" step="0.01" value={formData.distancia_total_km}
                    onChange={e => field('distancia_total_km', e.target.value)} />
                </div>
              </div>
              <div>
                <label className="block text-xs font-display uppercase tracking-wide mb-1" style={{ color: 'var(--text-muted)' }}>Nombre *</label>
                <input className="input-dark w-full" required value={formData.nombre}
                  onChange={e => field('nombre', e.target.value)} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-display uppercase tracking-wide mb-1" style={{ color: 'var(--text-muted)' }}>Origen *</label>
                  <input className="input-dark w-full" required value={formData.origen}
                    onChange={e => field('origen', e.target.value)} />
                </div>
                <div>
                  <label className="block text-xs font-display uppercase tracking-wide mb-1" style={{ color: 'var(--text-muted)' }}>Destino *</label>
                  <input className="input-dark w-full" required value={formData.destino}
                    onChange={e => field('destino', e.target.value)} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-display uppercase tracking-wide mb-1" style={{ color: 'var(--text-muted)' }}>Municipalidad *</label>
                  <select className="input-dark w-full" required value={formData.municipalidad_id}
                    onChange={e => field('municipalidad_id', e.target.value)}>
                    <option value="">Seleccionar…</option>
                    {municipalidades.map(m => <option key={m.id} value={m.id}>{m.nombre}</option>)}
                  </select>
                </div>
                <div className="flex items-end pb-1">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={formData.activa}
                      onChange={e => field('activa', e.target.checked)} />
                    <span className="text-xs font-display uppercase tracking-wide" style={{ color: 'var(--text-muted)' }}>Activa</span>
                  </label>
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="submit" className="flex-1 py-2 rounded font-display font-semibold text-xs uppercase tracking-wide"
                  style={{ background: 'var(--accent-amber)', color: '#07080a' }}>
                  {editando ? 'Guardar Cambios' : 'Registrar Línea'}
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

      {/* Grid de líneas */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {lineas.map((linea, i) => {
          const accent = LINE_ACCENTS[linea.numero] || DEFAULT_ACCENT
          return (
            <div
              key={linea.id}
              className="rounded-lg p-5 transition-all duration-200"
              style={{
                background: 'var(--bg-surface)',
                border: `1px solid ${accent.border}`,
                animationDelay: `${i * 50}ms`,
              }}
            >
              <div className="flex items-start justify-between mb-4">
                <div
                  className="w-12 h-12 rounded-lg flex items-center justify-center font-mono font-bold text-xl flex-shrink-0"
                  style={{ background: accent.dim, border: `2px solid ${accent.border}`, color: accent.color, fontFamily: '"JetBrains Mono", monospace' }}
                >
                  {linea.numero}
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className="badge"
                    style={linea.activa
                      ? { background: 'rgba(34,197,94,0.1)', color: 'var(--accent-green)', border: '1px solid rgba(34,197,94,0.2)', fontSize: '0.6rem' }
                      : { background: 'var(--bg-elevated)', color: 'var(--text-subtle)', border: '1px solid var(--bg-border)', fontSize: '0.6rem' }}
                  >
                    {linea.activa ? 'Activa' : 'Inactiva'}
                  </span>
                </div>
              </div>

              <h3 className="font-display font-semibold text-base uppercase tracking-wide truncate mb-3" style={{ color: 'var(--text-primary)' }}>
                {linea.nombre}
              </h3>

              <div className="rounded px-3 py-2 mb-4 space-y-1" style={{ background: 'var(--bg-base)', border: '1px solid var(--bg-border)' }}>
                <p className="font-body text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                  <span style={{ color: accent.color, fontWeight: 600 }}>A</span> {linea.origen}
                </p>
                <div className="h-px" style={{ background: accent.dim }} />
                <p className="font-body text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                  <span style={{ color: accent.color, fontWeight: 600 }}>B</span> {linea.destino}
                </p>
              </div>

              <div className="flex gap-4 mb-4">
                {[
                  { label: 'km', value: linea.distancia_total_km ?? '—' },
                  { label: 'Buses', value: linea._count?.buses ?? 0 },
                  { label: 'Est.', value: linea._count?.estaciones ?? 0 },
                ].map(({ label, value }) => (
                  <div key={label}>
                    <p className="font-mono font-medium tabular-nums" style={{ color: accent.color, fontSize: '0.9rem', fontFamily: '"JetBrains Mono", monospace' }}>
                      {value}
                    </p>
                    <p className="font-display text-xs uppercase tracking-wide" style={{ color: 'var(--text-subtle)' }}>{label}</p>
                  </div>
                ))}
              </div>

              <div className="flex gap-2">
                <Link
                  to={`/lineas/${linea.id}`}
                  className="flex-1 text-center py-1.5 rounded text-xs font-display uppercase tracking-wide transition-all"
                  style={{ background: accent.dim, color: accent.color, border: `1px solid ${accent.border}` }}
                >
                  Ver Detalle
                </Link>
                {canWrite && (
                  <>
                    <button
                      onClick={() => openEditar(linea)}
                      className="px-3 py-1.5 rounded text-xs font-display uppercase tracking-wide transition-all"
                      style={{ border: '1px solid var(--bg-border)', color: 'var(--text-muted)' }}
                    >
                      Editar
                    </button>
                    {isAdmin?.() && (
                      <button
                        onClick={() => handleEliminar(linea)}
                        className="px-3 py-1.5 rounded text-xs font-display uppercase tracking-wide transition-all"
                        style={{ border: '1px solid rgba(239,68,68,0.2)', color: 'var(--accent-red)' }}
                      >
                        ×
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
