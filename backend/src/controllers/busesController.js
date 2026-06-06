const prisma = require('../utils/prismaClient')
const { checkSobrecapacidad, checkEsperaExtendida } = require('../utils/alertas')

// GET /api/buses
const getAll = async (req, res, next) => {
  try {
    const buses = await prisma.bus.findMany({
      include: {
        linea: { select: { numero: true, nombre: true } },
        parqueo: { select: { nombre: true, estacion: { select: { nombre: true } } } },
        piloto: { select: { nombres: true, apellidos: true } },
      },
      orderBy: { numero_placa: 'asc' },
    })
    res.json(buses)
  } catch (err) { next(err) }
}

// POST /api/buses
const create = async (req, res, next) => {
  try {
    const { numero_placa, capacidad_max_pasajeros, modelo, anio, linea_id, parqueo_id, estado } = req.body

    if (!numero_placa || !parqueo_id) {
      return res.status(400).json({ error: 'numero_placa y parqueo_id son requeridos' })
    }

    // Validar regla de negocio: min buses = estaciones, max = doble de estaciones
    if (linea_id) {
      const estacionCount = await prisma.lineaEstacion.count({ where: { linea_id: parseInt(linea_id) } })
      const busCount = await prisma.bus.count({ where: { linea_id: parseInt(linea_id) } })
      if (busCount >= estacionCount * 2) {
        return res.status(400).json({
          error: `La línea ya tiene el máximo permitido de buses (${estacionCount * 2} buses para ${estacionCount} estaciones)`,
        })
      }
    }

    const bus = await prisma.bus.create({
      data: {
        numero_placa,
        capacidad_max_pasajeros: parseInt(capacidad_max_pasajeros) || 80,
        modelo: modelo || null,
        anio: anio ? parseInt(anio) : null,
        estado: estado || 'ACTIVO',
        linea_id: linea_id ? parseInt(linea_id) : null,
        parqueo_id: parseInt(parqueo_id),
      },
      include: { linea: true, parqueo: true },
    })
    res.status(201).json(bus)
  } catch (err) { next(err) }
}

// PUT /api/buses/:id/parqueo — Cambiar parqueo (nunca puede quedar sin parqueo)
const updateParqueo = async (req, res, next) => {
  try {
    const { parqueoId } = req.body
    if (!parqueoId) return res.status(400).json({ error: 'parqueoId es requerido. Un bus nunca puede quedar sin parqueo.' })

    // Verificar que el parqueo existe
    await prisma.parqueo.findUniqueOrThrow({ where: { id: parseInt(parqueoId) } })

    const bus = await prisma.bus.update({
      where: { id: parseInt(req.params.id) },
      data: { parqueo_id: parseInt(parqueoId) },
      include: { parqueo: true },
    })
    res.json(bus)
  } catch (err) { next(err) }
}

// PUT /api/buses/:id/pasajeros — Actualizar conteo y disparar alertas
const updatePasajeros = async (req, res, next) => {
  try {
    const { pasajeros, estacionId } = req.body
    if (pasajeros === undefined || pasajeros === null) {
      return res.status(400).json({ error: 'El campo pasajeros es requerido' })
    }

    const bus = await prisma.bus.update({
      where: { id: parseInt(req.params.id) },
      data: { pasajeros_actuales: parseInt(pasajeros) },
    })

    // Ejecutar verificaciones de alertas (reglas 13 y 14)
    const [alertaSobre, alertaEspera] = await Promise.all([
      checkSobrecapacidad(bus.id, estacionId),
      checkEsperaExtendida(bus.id),
    ])

    res.json({
      bus,
      alertas: {
        sobrecapacidad: alertaSobre ? 'Alerta generada' : null,
        esperaExtendida: alertaEspera ? 'Alerta generada' : null,
      },
    })
  } catch (err) { next(err) }
}

// PATCH /api/buses/:id/estado — Cambiar estado operacional
const updateEstado = async (req, res, next) => {
  try {
    const { estado } = req.body
    const ESTADOS = ['ACTIVO', 'INACTIVO', 'MANTENIMIENTO']
    if (!ESTADOS.includes(estado)) {
      return res.status(400).json({ error: `Estado inválido. Opciones: ${ESTADOS.join(', ')}` })
    }
    const bus = await prisma.bus.update({
      where: { id: parseInt(req.params.id) },
      data: { estado },
    })
    res.json(bus)
  } catch (err) { next(err) }
}

// PATCH /api/buses/:id/linea — Reasignar línea
const updateLinea = async (req, res, next) => {
  try {
    const { linea_id } = req.body
    const bus = await prisma.bus.update({
      where: { id: parseInt(req.params.id) },
      data: { linea_id: linea_id ? parseInt(linea_id) : null },
      include: { linea: { select: { numero: true, nombre: true } } },
    })
    res.json(bus)
  } catch (err) { next(err) }
}

module.exports = { getAll, create, updateParqueo, updatePasajeros, updateEstado, updateLinea }
