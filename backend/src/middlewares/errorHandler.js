// Middleware global de manejo de errores
function errorHandler(err, req, res, next) {
  console.error('Error:', err.stack || err.message)

  // Error de Prisma — registro no encontrado
  if (err.code === 'P2025') {
    return res.status(404).json({ error: 'Registro no encontrado' })
  }
  // Error de Prisma — violación de unicidad
  if (err.code === 'P2002') {
    return res.status(409).json({ error: 'Ya existe un registro con esos datos únicos', campo: err.meta?.target })
  }
  // Error de Prisma — violación de FK
  if (err.code === 'P2003') {
    return res.status(400).json({ error: 'Referencia inválida: el registro relacionado no existe' })
  }

  const status = err.status || err.statusCode || 500
  const message = err.message || 'Error interno del servidor'
  res.status(status).json({ error: message })
}

module.exports = errorHandler
