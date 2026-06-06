const prisma = require('../utils/prismaClient')

// GET /api/estaciones
const getAll = async (req, res, next) => {
  try {
    const estaciones = await prisma.estacion.findMany({
      include: {
        municipalidad: { select: { nombre: true } },
        _count: { select: { accesos: true, lineas: true } },
      },
      orderBy: { nombre: 'asc' },
    })
    res.json(estaciones)
  } catch (err) { next(err) }
}

// GET /api/estaciones/:id — Detalle con accesos, guardias, operador, PC
const getById = async (req, res, next) => {
  try {
    const estacion = await prisma.estacion.findUniqueOrThrow({
      where: { id: parseInt(req.params.id) },
      include: {
        municipalidad: true,
        accesos: { include: { guardias: true } },
        parqueos: true,
        operador: true,
        pc_trabajo: true,
        lineas: {
          include: { linea: { select: { numero: true, nombre: true } } },
          orderBy: { orden_secuencia: 'asc' },
        },
      },
    })
    res.json(estacion)
  } catch (err) { next(err) }
}

// GET /api/estaciones/:id/accesos
const getAccesos = async (req, res, next) => {
  try {
    const accesos = await prisma.acceso.findMany({
      where: { estacion_id: parseInt(req.params.id) },
      include: { guardias: true },
    })
    res.json(accesos)
  } catch (err) { next(err) }
}

// GET /api/estaciones/:id/buses-en-ruta
// Buses activos cuya línea pasa por esta estación
const getBusesEnRuta = async (req, res, next) => {
  try {
    const estacionId = parseInt(req.params.id)
    // Obtener líneas que pasan por esta estación
    const lineaEstaciones = await prisma.lineaEstacion.findMany({
      where: { estacion_id: estacionId },
      select: { linea_id: true },
    })
    const lineaIds = lineaEstaciones.map(le => le.linea_id)
    // Buses activos de esas líneas
    const buses = await prisma.bus.findMany({
      where: { linea_id: { in: lineaIds }, estado: 'ACTIVO' },
      include: { linea: { select: { numero: true, nombre: true } } },
    })
    res.json(buses)
  } catch (err) { next(err) }
}

// POST /api/estaciones
const create = async (req, res, next) => {
  try {
    const { nombre, zona, direccion, capacidad_max_pasajeros, tiene_parqueo, municipalidad_id } = req.body
    if (!nombre || !zona || !municipalidad_id) {
      return res.status(400).json({ error: 'nombre, zona y municipalidad_id son requeridos' })
    }
    const { latitud, longitud } = req.body
    const estacion = await prisma.estacion.create({
      data: {
        nombre,
        zona: parseInt(zona),
        direccion: direccion || null,
        capacidad_max_pasajeros: capacidad_max_pasajeros ? parseInt(capacidad_max_pasajeros) : 200,
        tiene_parqueo: tiene_parqueo !== undefined ? Boolean(tiene_parqueo) : false,
        latitud:  latitud  ? parseFloat(latitud)  : null,
        longitud: longitud ? parseFloat(longitud) : null,
        municipalidad_id: parseInt(municipalidad_id),
      },
      include: { municipalidad: { select: { nombre: true } } },
    })

    await prisma.logAuditoria.create({
      data: {
        usuario_id: req.user?.id ?? null,
        usuario_nombre: req.user?.nombre ?? null,
        accion: 'CREAR',
        tabla_afectada: 'estacion',
        registro_id: estacion.id,
        descripcion: `Estación "${estacion.nombre}" (Zona ${estacion.zona}) creada`,
      },
    })

    res.status(201).json(estacion)
  } catch (err) {
    if (err.code === 'P2002') return res.status(409).json({ error: 'Ya existe una estación con ese nombre' })
    next(err)
  }
}

// PUT /api/estaciones/:id
const update = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id)
    const { nombre, zona, direccion, capacidad_max_pasajeros, tiene_parqueo, municipalidad_id, latitud, longitud } = req.body
    const data = {}
    if (nombre !== undefined) data.nombre = nombre
    if (zona !== undefined) data.zona = parseInt(zona)
    if (direccion !== undefined) data.direccion = direccion
    if (capacidad_max_pasajeros !== undefined) data.capacidad_max_pasajeros = parseInt(capacidad_max_pasajeros)
    if (tiene_parqueo !== undefined) data.tiene_parqueo = Boolean(tiene_parqueo)
    if (municipalidad_id !== undefined) data.municipalidad_id = parseInt(municipalidad_id)
    if (latitud  !== undefined) data.latitud  = latitud  ? parseFloat(latitud)  : null
    if (longitud !== undefined) data.longitud = longitud ? parseFloat(longitud) : null

    const estacion = await prisma.estacion.update({
      where: { id },
      data,
      include: { municipalidad: { select: { nombre: true } } },
    })

    await prisma.logAuditoria.create({
      data: {
        usuario_id: req.user?.id ?? null,
        usuario_nombre: req.user?.nombre ?? null,
        accion: 'MODIFICAR',
        tabla_afectada: 'estacion',
        registro_id: estacion.id,
        descripcion: `Estación "${estacion.nombre}" modificada`,
      },
    })

    res.json(estacion)
  } catch (err) {
    if (err.code === 'P2002') return res.status(409).json({ error: 'Ya existe una estación con ese nombre' })
    next(err)
  }
}

// DELETE /api/estaciones/:id
const remove = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id)
    const est = await prisma.estacion.findUniqueOrThrow({ where: { id }, select: { nombre: true } })
    await prisma.estacion.delete({ where: { id } })

    await prisma.logAuditoria.create({
      data: {
        usuario_id: req.user?.id ?? null,
        usuario_nombre: req.user?.nombre ?? null,
        accion: 'ELIMINAR',
        tabla_afectada: 'estacion',
        registro_id: id,
        descripcion: `Estación "${est.nombre}" eliminada`,
      },
    })

    res.json({ message: 'Estación eliminada exitosamente' })
  } catch (err) { next(err) }
}

// PATCH /api/estaciones/:id/coords — Actualizar coordenadas GPS
const updateCoords = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id)
    const { latitud, longitud } = req.body
    if (latitud === undefined || longitud === undefined) {
      return res.status(400).json({ error: 'latitud y longitud son requeridos' })
    }
    const est = await prisma.estacion.update({
      where: { id },
      data: {
        latitud:  latitud  !== null ? parseFloat(latitud)  : null,
        longitud: longitud !== null ? parseFloat(longitud) : null,
      },
      select: { id: true, nombre: true, latitud: true, longitud: true },
    })
    res.json(est)
  } catch (err) { next(err) }
}

module.exports = { getAll, getById, getAccesos, getBusesEnRuta, create, update, remove, updateCoords }
