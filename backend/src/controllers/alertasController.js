const prisma = require('../utils/prismaClient')

// GET /api/alertas — Ver alertas activas
const getAll = async (req, res, next) => {
  try {
    const alertas = await prisma.alertaCapacidad.findMany({
      where: { activa: true },
      include: {
        bus: { select: { numero_placa: true, capacidad_max_pasajeros: true, pasajeros_actuales: true } },
        estacion: { select: { nombre: true, zona: true } },
      },
      orderBy: { creada_at: 'desc' },
    })
    res.json(alertas)
  } catch (err) { next(err) }
}

// POST /api/alertas/resolver/:id — Marcar alerta como resuelta
const resolver = async (req, res, next) => {
  try {
    const alerta = await prisma.alertaCapacidad.update({
      where: { id: parseInt(req.params.id) },
      data: {
        activa: false,
        resuelta_at: new Date(),
      },
    })
    res.json({ message: 'Alerta resuelta exitosamente', alerta })
  } catch (err) { next(err) }
}

module.exports = { getAll, resolver }
