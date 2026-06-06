import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { authAPI } from '../services/api'
import { useAuth } from '../context/AuthContext'
import ThemeToggle from '../components/ThemeToggle'

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await authAPI.login(email, password)
      login(res.data.user, res.data.token)
      navigate('/', { replace: true })
    } catch (err) {
      setError(err.response?.data?.error || 'Error al iniciar sesión')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4"
      style={{ background: 'var(--bg-base)' }}
    >
      {/* Theme toggle — esquina superior derecha */}
      <div className="fixed top-4 right-4" style={{ width: 180 }}>
        <ThemeToggle />
      </div>

      <div className="w-full max-w-sm animate-fade-up">
        {/* Logo */}
        <div className="flex flex-col items-center mb-10">
          <div
            className="w-14 h-14 rounded-xl flex items-center justify-center font-display font-bold text-xl mb-4"
            style={{ background: 'var(--accent)', color: 'var(--bg-base)' }}
          >
            TM
          </div>
          <h1
            className="font-display font-bold uppercase tracking-tight text-2xl"
            style={{ color: 'var(--text-primary)' }}
          >
            Transmetro
          </h1>
          <p
            className="font-display text-xs uppercase tracking-widest mt-1"
            style={{ color: 'var(--text-muted)' }}
          >
            Centro de Control · Guatemala
          </p>
        </div>

        {/* Card */}
        <div
          className="rounded-xl p-8"
          style={{
            background: 'var(--bg-surface)',
            border: '1px solid var(--bg-border)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <p
            className="font-display font-semibold uppercase tracking-widest text-xs mb-6"
            style={{ color: 'var(--text-muted)' }}
          >
            Iniciar Sesión
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label-dark">Correo electrónico</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                className="input-dark"
                placeholder="usuario@transmetro.gt"
                autoComplete="email"
              />
            </div>
            <div>
              <label className="label-dark">Contraseña</label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                className="input-dark"
                placeholder="••••••••"
                autoComplete="current-password"
              />
            </div>

            {error && (
              <div
                className="rounded px-3 py-2.5 text-sm font-body"
                style={{
                  background: 'var(--accent-red-dim)',
                  border: '1px solid rgba(239,68,68,0.25)',
                  color: 'var(--accent-red)',
                }}
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full justify-center mt-2 disabled:opacity-50"
              style={{ cursor: loading ? 'not-allowed' : 'pointer' }}
            >
              {loading ? 'Verificando…' : 'Ingresar al sistema'}
            </button>
          </form>
        </div>

        {/* Demo credentials */}
        <div
          className="mt-4 rounded-lg px-4 py-3"
          style={{
            background: 'var(--bg-elevated)',
            border: '1px solid var(--bg-border)',
          }}
        >
          <p
            className="font-display text-xs uppercase tracking-widest mb-2"
            style={{ color: 'var(--text-subtle)' }}
          >
            Credenciales de demostración
          </p>
          <div className="space-y-1">
            {[
              ['Admin',      'admin@transmetro.gt',      'admin123'],
              ['Supervisor', 'supervisor@transmetro.gt', 'super123'],
              ['Operador',   'operador@transmetro.gt',   'operador123'],
              ['Lector',     'lector@transmetro.gt',     'lector123'],
            ].map(([rol, em, pw]) => (
              <button
                key={em}
                type="button"
                onClick={() => { setEmail(em); setPassword(pw) }}
                className="w-full text-left flex items-center gap-2 py-1 transition-opacity hover:opacity-80"
              >
                <span
                  className="badge"
                  style={{
                    background: 'var(--accent-dim)',
                    color: 'var(--accent)',
                    border: '1px solid var(--accent-border)',
                    fontSize: '0.55rem',
                    minWidth: '5rem',
                    justifyContent: 'center',
                  }}
                >
                  {rol}
                </span>
                <span
                  className="font-mono text-xs"
                  style={{ color: 'var(--text-muted)', fontFamily: '"JetBrains Mono", monospace' }}
                >
                  {em}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
