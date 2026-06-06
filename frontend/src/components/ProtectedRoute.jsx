import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

/**
 * Protege una ruta:
 *  - Si no hay sesión → redirige a /login
 *  - Si se especifica minRole y el usuario no lo cumple → redirige a /
 */
export default function ProtectedRoute({ children, minRole }) {
  const { user, hasMinRole } = useAuth()

  if (!user) return <Navigate to="/login" replace />

  if (minRole && !hasMinRole(minRole)) return <Navigate to="/" replace />

  return children
}
