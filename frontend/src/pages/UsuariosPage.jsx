import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { usuariosAPI } from '../services/api'
import LoadingSpinner from '../components/LoadingSpinner'

const ROLES = ['ADMIN', 'SUPERVISOR', 'OPERADOR', 'LECTOR']

const ROL_STYLE = {
  ADMIN:      { background: 'rgba(239,68,68,0.1)',    color: 'var(--accent-red)',    border: '1px solid rgba(239,68,68,0.2)'    },
  SUPERVISOR: { background: 'rgba(245,158,11,0.1)',   color: 'var(--accent-amber)',  border: '1px solid rgba(245,158,11,0.2)'   },
  OPERADOR:   { background: 'rgba(6,182,212,0.1)',    color: 'var(--accent-cyan)',   border: '1px solid rgba(6,182,212,0.2)'    },
  LECTOR:     { background: 'var(--bg-elevated)',     color: 'var(--text-muted)',    border: '1px solid var(--bg-border)'        },
}

const ROL_DESCRIPTION = {
  ADMIN:      'Acceso total — gestión de usuarios y sistema completo',
  SUPERVISOR: 'Gestión operacional — buses, pilotos, alertas',
  OPERADOR:   'Actualizar pasajeros y resolver alertas',
  LECTOR:     'Solo lectura — sin acciones de escritura',
}

export default function UsuariosPage() {
  const { user: currentUser } = useAuth()
  const [usuarios, setUsuarios] = useState([])
  const [loading, setLoading] = useState(true)
  const [msg, setMsg] = useState({ text: '', type: 'info' })

  // Formulario nuevo usuario
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState({ nombre: '', email: '', password: '', rol: 'LECTOR' })
  const [formLoading, setFormLoading] = useState(false)

  // Modal de cambio de contraseña
  const [resetModal, setResetModal] = useState(null) // { id, nombre }
  const [newPassword, setNewPassword] = useState('')
  const [resetLoading, setResetLoading] = useState(false)

  const fetchUsuarios = () =>
    usuariosAPI.getAll()
      .then(r => setUsuarios(r.data))
      .catch(console.error)
      .finally(() => setLoading(false))

  useEffect(() => { fetchUsuarios() }, [])

  const showMsg = (text, type = 'ok') => {
    setMsg({ text, type })
    setTimeout(() => setMsg({ text: '', type: 'info' }), 4000)
  }

  const handleCreate = async (e) => {
    e.preventDefault()
    setFormLoading(true)
    try {
      await usuariosAPI.create(formData)
      showMsg(`Usuario "${formData.nombre}" creado exitosamente`)
      setShowForm(false)
      setFormData({ nombre: '', email: '', password: '', rol: 'LECTOR' })
      fetchUsuarios()
    } catch (err) {
      showMsg(err.response?.data?.error || 'Error al crear usuario', 'error')
    } finally {
      setFormLoading(false)
    }
  }

  const handleRolChange = async (id, newRol) => {
    try {
      await usuariosAPI.updateRol(id, newRol)
      showMsg('Rol actualizado')
      setUsuarios(prev => prev.map(u => u.id === id ? { ...u, rol: newRol } : u))
    } catch (err) {
      showMsg(err.response?.data?.error || 'Error al actualizar rol', 'error')
    }
  }

  const handleToggle = async (id) => {
    try {
      const res = await usuariosAPI.toggleActivo(id)
      showMsg(res.data.activo ? 'Usuario activado' : 'Usuario desactivado')
      setUsuarios(prev => prev.map(u => u.id === id ? { ...u, activo: res.data.activo } : u))
    } catch (err) {
      showMsg(err.response?.data?.error || 'Error', 'error')
    }
  }

  const handleResetPassword = async () => {
    if (!newPassword || newPassword.length < 6) {
      showMsg('La contraseña debe tener al menos 6 caracteres', 'error')
      return
    }
    setResetLoading(true)
    try {
      await usuariosAPI.resetPassword(resetModal.id, newPassword)
      showMsg(`Contraseña de "${resetModal.nombre}" actualizada`)
      setResetModal(null)
      setNewPassword('')
    } catch (err) {
      showMsg(err.response?.data?.error || 'Error al cambiar contraseña', 'error')
    } finally {
      setResetLoading(false)
    }
  }

  if (loading) return <LoadingSpinner text="Cargando usuarios..." />

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <p className="font-display font-semibold uppercase tracking-widest text-xs mb-1" style={{ color: 'var(--accent-red)' }}>
            Administración
          </p>
          <h1 className="page-title">
            Gestión de Usuarios
            <span className="font-mono ml-3 text-base font-medium" style={{ color: 'var(--text-muted)', fontFamily: '"JetBrains Mono", monospace' }}>
              [{usuarios.length}]
            </span>
          </h1>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="btn-primary">
          + Nuevo Usuario
        </button>
      </div>

      {/* Roles reference */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
        {ROLES.map(rol => (
          <div
            key={rol}
            className="rounded-lg px-4 py-3"
            style={{ background: 'var(--bg-surface)', border: `1px solid ${ROL_STYLE[rol].border.replace('1px solid ', '')}` }}
          >
            <span className="badge" style={{ ...ROL_STYLE[rol], fontSize: '0.6rem', display: 'inline-flex' }}>{rol}</span>
            <p className="font-body text-xs mt-1.5" style={{ color: 'var(--text-muted)' }}>
              {ROL_DESCRIPTION[rol]}
            </p>
          </div>
        ))}
      </div>

      {/* Toast */}
      {msg.text && (
        <div
          className="flex items-center justify-between px-4 py-3 rounded-lg text-sm font-body"
          style={{
            background: msg.type === 'error' ? 'rgba(239,68,68,0.1)' : 'rgba(34,197,94,0.1)',
            border: `1px solid ${msg.type === 'error' ? 'rgba(239,68,68,0.2)' : 'rgba(34,197,94,0.2)'}`,
            color: msg.type === 'error' ? 'var(--accent-red)' : 'var(--accent-green)',
          }}
        >
          <span>{msg.text}</span>
          <button onClick={() => setMsg({ text: '', type: 'info' })} className="ml-4 font-display text-xs uppercase tracking-wider opacity-70">
            ✕
          </button>
        </div>
      )}

      {/* Form */}
      {showForm && (
        <div
          className="rounded-lg p-5 animate-fade-up"
          style={{ background: 'var(--bg-surface)', border: '1px solid var(--bg-border)' }}
        >
          <p className="font-display font-semibold uppercase tracking-widest text-xs mb-4" style={{ color: 'var(--text-muted)' }}>
            Registrar Nuevo Usuario
          </p>
          <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="label-dark">Nombre completo *</label>
              <input
                required
                value={formData.nombre}
                onChange={e => setFormData({ ...formData, nombre: e.target.value })}
                className="input-dark"
                placeholder="Juan García"
              />
            </div>
            <div>
              <label className="label-dark">Correo electrónico *</label>
              <input
                required type="email"
                value={formData.email}
                onChange={e => setFormData({ ...formData, email: e.target.value })}
                className="input-dark"
                placeholder="usuario@transmetro.gt"
              />
            </div>
            <div>
              <label className="label-dark">Contraseña *</label>
              <input
                required type="password"
                value={formData.password}
                onChange={e => setFormData({ ...formData, password: e.target.value })}
                className="input-dark"
                placeholder="Mín. 6 caracteres"
              />
            </div>
            <div>
              <label className="label-dark">Rol</label>
              <select
                value={formData.rol}
                onChange={e => setFormData({ ...formData, rol: e.target.value })}
                className="input-dark"
              >
                {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            <div className="md:col-span-2 lg:col-span-4 flex gap-2">
              <button type="submit" disabled={formLoading} className="btn-primary disabled:opacity-50">
                {formLoading ? 'Creando…' : 'Crear Usuario'}
              </button>
              <button type="button" onClick={() => setShowForm(false)} className="btn-ghost">
                Cancelar
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Users table */}
      <div
        className="rounded-lg overflow-hidden"
        style={{ background: 'var(--bg-surface)', border: '1px solid var(--bg-border)' }}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr style={{ background: 'var(--bg-elevated)', borderBottom: '1px solid var(--bg-border)' }}>
                {['Usuario', 'Email', 'Rol', 'Estado', 'Creado', 'Acciones'].map(h => (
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
              {usuarios.map(u => {
                const isMe = u.id === currentUser?.id
                return (
                  <tr
                    key={u.id}
                    style={{ borderBottom: '1px solid var(--bg-border)', opacity: u.activo ? 1 : 0.5 }}
                    onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-elevated)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div
                          className="w-7 h-7 rounded-full flex items-center justify-center font-display font-bold text-xs flex-shrink-0"
                          style={{ background: 'var(--bg-border)', color: 'var(--text-muted)' }}
                        >
                          {u.nombre.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-body font-medium text-sm" style={{ color: 'var(--text-primary)' }}>
                            {u.nombre}
                            {isMe && (
                              <span className="ml-2 font-display text-xs uppercase tracking-wide" style={{ color: 'var(--accent-amber)' }}>
                                (tú)
                              </span>
                            )}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td
                      className="px-4 py-3"
                      style={{ color: 'var(--text-muted)', fontFamily: '"JetBrains Mono", monospace', fontSize: '0.75rem' }}
                    >
                      {u.email}
                    </td>
                    <td className="px-4 py-3">
                      {isMe ? (
                        <span className="badge" style={{ ...ROL_STYLE[u.rol], fontSize: '0.6rem' }}>{u.rol}</span>
                      ) : (
                        <select
                          value={u.rol}
                          onChange={e => handleRolChange(u.id, e.target.value)}
                          className="font-display font-semibold uppercase tracking-wide rounded px-2 py-1 text-xs transition-all"
                          style={{
                            ...ROL_STYLE[u.rol],
                            background: ROL_STYLE[u.rol].background,
                            border: ROL_STYLE[u.rol].border,
                            cursor: 'pointer',
                            outline: 'none',
                          }}
                        >
                          {ROLES.map(r => <option key={r} value={r} style={{ background: 'var(--bg-elevated)', color: 'var(--text-primary)' }}>{r}</option>)}
                        </select>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className="badge"
                        style={u.activo
                          ? { background: 'rgba(34,197,94,0.1)', color: 'var(--accent-green)', border: '1px solid rgba(34,197,94,0.2)', fontSize: '0.6rem' }
                          : { background: 'var(--bg-elevated)', color: 'var(--text-subtle)', border: '1px solid var(--bg-border)', fontSize: '0.6rem' }
                        }
                      >
                        {u.activo ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td
                      className="px-4 py-3"
                      style={{ color: 'var(--text-subtle)', fontFamily: '"JetBrains Mono", monospace', fontSize: '0.7rem' }}
                    >
                      {new Date(u.creado_at).toLocaleDateString('es-GT')}
                    </td>
                    <td className="px-4 py-3">
                      {!isMe && (
                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => handleToggle(u.id)}
                            className="font-display text-xs uppercase tracking-wider transition-colors"
                            style={{ color: u.activo ? 'var(--accent-red)' : 'var(--accent-green)' }}
                          >
                            {u.activo ? 'Desactivar' : 'Activar'}
                          </button>
                          <button
                            onClick={() => { setResetModal({ id: u.id, nombre: u.nombre }); setNewPassword('') }}
                            className="font-display text-xs uppercase tracking-wider transition-colors"
                            style={{ color: 'var(--accent-amber)' }}
                          >
                            Contraseña
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Reset password modal */}
      {resetModal && (
        <div
          className="fixed inset-0 flex items-center justify-center z-50"
          style={{ background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(4px)' }}
        >
          <div
            className="rounded-lg p-6 w-80 space-y-4 animate-fade-up"
            style={{ background: 'var(--bg-elevated)', border: '1px solid var(--bg-border)' }}
          >
            <div>
              <p className="font-display font-semibold uppercase tracking-widest text-xs" style={{ color: 'var(--text-muted)' }}>
                Cambiar Contraseña
              </p>
              <p className="font-body text-sm mt-1" style={{ color: 'var(--text-primary)' }}>
                {resetModal.nombre}
              </p>
            </div>
            <div>
              <label className="label-dark">Nueva contraseña (mín. 6 caracteres)</label>
              <input
                type="password"
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                className="input-dark"
                placeholder="••••••••"
                autoFocus
              />
            </div>
            <div className="flex gap-2 pt-1">
              <button
                onClick={handleResetPassword}
                disabled={resetLoading}
                className="btn-primary flex-1 justify-center disabled:opacity-50"
              >
                {resetLoading ? 'Guardando…' : 'Guardar'}
              </button>
              <button onClick={() => setResetModal(null)} className="btn-ghost flex-1 justify-center">
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
