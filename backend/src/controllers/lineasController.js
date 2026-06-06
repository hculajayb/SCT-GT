const prisma = require('../utils/prismaClient')

// GET /api/lineas — Listar todas las líneas
const getAll = async (req, res, next) => {
  try {
    const lineas = await prisma.linea.findMany({
      include: {
        municipalidad: { select: { nombre: true } },
        _count: { select: { estaciones: true, buses: true } },
      },
      orderBy: { numero: 'asc' },
    })
    res.json(lineas)
  } catch (err) { next(err) }
}

// GET /api/lineas/:id — Detalle de línea con estaciones y buses
const getById = async (req, res, next) => {
  try {
    const linea = await prisma.linea.findUniqueOrThrow({
      where: { id: parseInt(req.params.id) },
      include: {
        municipalidad: true,
        estaciones: {
          include: { estacion: true },
          orderBy: { orden_secuencia: 'asc' },
        },
        buses: { include: { parqueo: true } },
        _count: { select: { estaciones: true, buses: true } },
      },
    })
    res.json(linea)
  } catch (err) { next(err) }
}

// GET /api/lineas/:id/estaciones — Estaciones de una línea en orden
const getEstaciones = async (req, res, next) => {
  try {
    const estaciones = await prisma.lineaEstacion.findMany({
      where: { linea_id: parseInt(req.params.id) },
      include: { estacion: { include: { municipalidad: { select: { nombre: true } } } } },
      orderBy: { orden_secuencia: 'asc' },
    })
    res.json(estaciones)
  } catch (err) { next(err) }
}

// GET /api/lineas/:id/buses — Buses asignados a una línea
const getBuses = async (req, res, next) => {
  try {
    const buses = await prisma.bus.findMany({
      where: { linea_id: parseInt(req.params.id) },
      include: { parqueo: true, piloto: true },
      orderBy: { numero_placa: 'asc' },
    })
    res.json(buses)
  } catch (err) { next(err) }
}

// GET /api/lineas/:id/distancia — Distancia total de la línea
const getDistancia = async (req, res, next) => {
  try {
    const linea = await prisma.linea.findUniqueOrThrow({
      where: { id: parseInt(req.params.id) },
      select: { numero: true, nombre: true, distancia_total_km: true },
    })
    // Calcular también la suma de distancias por tramo
    const tramos = await prisma.lineaEstacion.findMany({
      where: { linea_id: parseInt(req.params.id), distancia_desde_anterior_km: { not: null } },
      select: { distancia_desde_anterior_km: true },
    })
    const distanciaCalculada = tramos.reduce((acc, t) => acc + parseFloat(t.distancia_desde_anterior_km || 0), 0)
    res.json({
      linea: linea.numero,
      nombre: linea.nombre,
      distanciaTotal: linea.distancia_total_km,
      distanciaCalculadaKm: distanciaCalculada.toFixed(2),
    })
  } catch (err) { next(err) }
}

// POST /api/lineas — Crear nueva línea
const create = async (req, res, next) => {
  try {
    const { numero, nombre, origen, destino, distancia_total_km, municipalidad_id, activa } = req.body
    if (!numero || !nombre || !origen || !destino || !municipalidad_id) {
      return res.status(400).json({ error: 'numero, nombre, origen, destino y municipalidad_id son requeridos' })
    }
    const linea = await prisma.linea.create({
      data: {
        numero: parseInt(numero),
        nombre,
        origen,
        destino,
        distancia_total_km: distancia_total_km ? parseFloat(distancia_total_km) : null,
        activa: activa !== undefined ? Boolean(activa) : true,
        municipalidad_id: parseInt(municipalidad_id),
      },
      include: { municipalidad: { select: { nombre: true } } },
    })

    // Auditoría
    await prisma.logAuditoria.create({
      data: {
        usuario_id: req.user?.id ?? null,
        usuario_nombre: req.user?.nombre ?? null,
        accion: 'CREAR',
        tabla_afectada: 'linea',
        registro_id: linea.id,
        descripcion: `Línea ${linea.numero} — ${linea.nombre} creada`,
      },
    })

    res.status(201).json(linea)
  } catch (err) {
    if (err.code === 'P2002') return res.status(409).json({ error: 'El número de línea ya existe' })
    next(err)
  }
}

// PUT /api/lineas/:id — Actualizar línea
const update = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id)
    const { nombre, origen, destino, distancia_total_km, municipalidad_id, activa } = req.body
    const data = {}
    if (nombre !== undefined) data.nombre = nombre
    if (origen !== undefined) data.origen = origen
    if (destino !== undefined) data.destino = destino
    if (distancia_total_km !== undefined) data.distancia_total_km = distancia_total_km ? parseFloat(distancia_total_km) : null
    if (municipalidad_id !== undefined) data.municipalidad_id = parseInt(municipalidad_id)
    if (activa !== undefined) data.activa = Boolean(activa)

    const linea = await prisma.linea.update({
      where: { id },
      data,
      include: { municipalidad: { select: { nombre: true } } },
    })

    await prisma.logAuditoria.create({
      data: {
        usuario_id: req.user?.id ?? null,
        usuario_nombre: req.user?.nombre ?? null,
        accion: 'MODIFICAR',
        tabla_afectada: 'linea',
        registro_id: linea.id,
        descripcion: `Línea ${linea.numero} — ${linea.nombre} modificada`,
      },
    })

    res.json(linea)
  } catch (err) { next(err) }
}

// DELETE /api/lineas/:id — Eliminar línea
const remove = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id)
    const linea = await prisma.linea.findUniqueOrThrow({ where: { id }, select: { numero: true, nombre: true } })
    await prisma.linea.delete({ where: { id } })

    await prisma.logAuditoria.create({
      data: {
        usuario_id: req.user?.id ?? null,
        usuario_nombre: req.user?.nombre ?? null,
        accion: 'ELIMINAR',
        tabla_afectada: 'linea',
        registro_id: id,
        descripcion: `Línea ${linea.numero} — ${linea.nombre} eliminada`,
      },
    })

    res.json({ message: 'Línea eliminada exitosamente' })
  } catch (err) { next(err) }
}

module.exports = { getAll, getById, getEstaciones, getBuses, getDistancia, create, update, remove }
