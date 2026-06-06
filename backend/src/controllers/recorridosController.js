const prisma = require('../utils/prismaClient')

// POST /api/recorridos — Registrar visita de bus a estación
const create = async (req, res, next) => {
  try {
    const { bus_id, estacion_id, linea_id, orden_visita, pasajeros_registrados } = req.body
    if (!bus_id || !estacion_id || orden_visita === undefined) {
      return res.status(400).json({ error: 'bus_id, estacion_id y orden_visita son requeridos' })
    }

    const recorrido = await prisma.recorridoBus.create({
      data: {
        bus_id: parseInt(bus_id),
        estacion_id: parseInt(estacion_id),
        linea_id: linea_id ? parseInt(linea_id) : null,
        orden_visita: parseInt(orden_visita),
        fecha_visita: new Date(),
        hora_llegada: new Date(),
        pasajeros_registrados: pasajeros_registrados ? parseInt(pasajeros_registrados) : 0,
      },
      include: {
        bus: { select: { numero_placa: true } },
        estacion: { select: { nombre: true, zona: true, latitud: true, longitud: true } },
        linea: { select: { numero: true, nombre: true } },
      },
    })
    res.status(201).json(recorrido)
  } catch (err) { next(err) }
}

// GET /api/recorridos/bus/:id — Historial de un bus
const getByBus = async (req, res, next) => {
  try {
    const bus_id = parseInt(req.params.id)
    const { fecha } = req.query

    const where = { bus_id }
    if (fecha) where.fecha_visita = new Date(fecha)

    const recorridos = await prisma.recorridoBus.findMany({
      where,
      include: {
        estacion: { select: { nombre: true, zona: true, latitud: true, longitud: true } },
        linea: { select: { numero: true, nombre: true } },
      },
      orderBy: [{ fecha_visita: 'desc' }, { hora_llegada: 'desc' }],
      take: 100,
    })
    res.json(recorridos)
  } catch (err) { next(err) }
}

// GET /api/recorridos/estacion/:id — Visitas a una estación
const getByEstacion = async (req, res, next) => {
  try {
    const estacion_id = parseInt(req.params.id)
    const recorridos = await prisma.recorridoBus.findMany({
      where: { estacion_id },
      include: {
        bus: { select: { numero_placa: true, modelo: true } },
        linea: { select: { numero: true, nombre: true } },
      },
      orderBy: [{ fecha_visita: 'desc' }, { hora_llegada: 'desc' }],
      take: 100,
    })
    res.json(recorridos)
  } catch (err) { next(err) }
}

// GET /api/recorridos/recientes — Últimas visitas del sistema (dashboard)
const getRecientes = async (req, res, next) => {
  try {
    const limite = parseInt(req.query.limite) || 50
    const recorridos = await prisma.recorridoBus.findMany({
      include: {
        bus: { select: { numero_placa: true } },
        estacion: { select: { id: true, nombre: true, zona: true, latitud: true, longitud: true } },
        linea: { select: { numero: true } },
      },
      orderBy: { hora_llegada: 'desc' },
      take: limite,
    })
    res.json(recorridos)
  } catch (err) { next(err) }
}

// PUT /api/recorridos/:id — Editar recorrido (solo ADMIN)
const update = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id)
    const { bus_id, estacion_id, linea_id, orden_visita, pasajeros_registrados } = req.body
    const data = {}
    if (bus_id      !== undefined) data.bus_id      = parseInt(bus_id)
    if (estacion_id !== undefined) data.estacion_id = parseInt(estacion_id)
    if (linea_id    !== undefined) data.linea_id    = linea_id ? parseInt(linea_id) : null
    if (orden_visita          !== undefined) data.orden_visita          = parseInt(orden_visita)
    if (pasajeros_registrados !== undefined) data.pasajeros_registrados = parseInt(pasajeros_registrados)

    const recorrido = await prisma.recorridoBus.update({
      where: { id },
      data,
      include: {
        bus:     { select: { numero_placa: true } },
        estacion:{ select: { id: true, nombre: true, zona: true, latitud: true, longitud: true } },
        linea:   { select: { numero: true } },
      },
    })
    res.json(recorrido)
  } catch (err) { next(err) }
}

// DELETE /api/recorridos/:id — Eliminar recorrido (solo ADMIN)
const remove = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id)
    await prisma.recorridoBus.delete({ where: { id } })
    res.json({ message: 'Recorrido eliminado exitosamente' })
  } catch (err) { next(err) }
}

module.exports = { create, update, remove, getByBus, getByEstacion, getRecientes }
