const jwt = require('jsonwebtoken')

/**
 * Middleware que verifica el JWT en el header Authorization: Bearer <token>
 * Adjunta req.user = { id, email, rol, nombre }
 */
const authMiddleware = (req, res, next) => {
  const auth = req.headers.authorization
  if (!auth || !auth.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Autenticación requerida' })
  }
  try {
    const token = auth.split(' ')[1]
    req.user = jwt.verify(token, process.env.JWT_SECRET)
    next()
  } catch {
    return res.status(401).json({ error: 'Token inválido o expirado' })
  }
}

/**
 * Middleware de autorización por rol.
 * Jerarquía: LECTOR < OPERADOR < SUPERVISOR < ADMIN
 * requireRole('SUPERVISOR') permite SUPERVISOR y ADMIN.
 */
const ROLE_LEVEL = { LECTOR: 1, OPERADOR: 2, SUPERVISOR: 3, ADMIN: 4 }

const requireRole = (minRole) => (req, res, next) => {
  const userLevel = ROLE_LEVEL[req.user?.rol] ?? 0
  const minLevel = ROLE_LEVEL[minRole] ?? 99
  if (userLevel < minLevel) {
    return res.status(403).json({ error: 'No tienes permiso para realizar esta acción' })
  }
  next()
}

module.exports = { authMiddleware, requireRole }
