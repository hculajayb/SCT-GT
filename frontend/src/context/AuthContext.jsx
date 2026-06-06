import { createContext, useContext, useState, useCallback } from 'react'

const AuthContext = createContext(null)

// Jerarquía de roles para comparar permisos
const ROLE_LEVEL = { LECTOR: 1, OPERADOR: 2, SUPERVISOR: 3, ADMIN: 4 }

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem('tm_user')
      return stored ? JSON.parse(stored) : null
    } catch {
      return null
    }
  })

  const login = useCallback((userData, token) => {
    localStorage.setItem('tm_token', token)
    localStorage.setItem('tm_user', JSON.stringify(userData))
    setUser(userData)
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem('tm_token')
    localStorage.removeItem('tm_user')
    setUser(null)
  }, [])

  /**
   * Verifica si el usuario tiene al menos el rol mínimo requerido.
   * hasMinRole('SUPERVISOR') → true para SUPERVISOR y ADMIN
   */
  const hasMinRole = useCallback((minRole) => {
    if (!user?.rol) return false
    return (ROLE_LEVEL[user.rol] ?? 0) >= (ROLE_LEVEL[minRole] ?? 99)
  }, [user])

  const isAdmin      = useCallback(() => hasMinRole('ADMIN'),      [hasMinRole])
  const isSupervisor = useCallback(() => hasMinRole('SUPERVISOR'), [hasMinRole])
  const isOperador   = useCallback(() => hasMinRole('OPERADOR'),   [hasMinRole])

  return (
    <AuthContext.Provider value={{ user, login, logout, hasMinRole, isAdmin, isSupervisor, isOperador }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider')
  return ctx
}

export function getToken() {
  return localStorage.getItem('tm_token')
}
