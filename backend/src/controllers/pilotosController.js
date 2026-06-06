const prisma = require('../utils/prismaClient')

// GET /api/pilotos
const getAll = async (req, res, next) => {
  try {
    const pilotos = await prisma.piloto.findMany({
      include: {
        bus: { select: { numero_placa: true, modelo: true } },
        historial_educativo: { orderBy: { anio_graduacion: 'asc' } },
        direccion: true,
      },
      orderBy: { apellidos: 'asc' },
    })
    res.json(pilotos)
  } catch (err) { next(err) }
}

// POST /api/pilotos — Registrar piloto con historial y dirección
const create = async (req, res, next) => {
  try {
    const { nombres, apellidos, dpi, fecha_nacimiento, telefono, email, bus_id, historial, direccion } = req.body

    if (!nombres || !apellidos || !dpi) {
      return res.status(400).json({ error: 'nombres, apellidos y dpi son requeridos' })
    }

    const piloto = await prisma.piloto.create({
      data: {
        nombres,
        apellidos,
        dpi,
        fecha_nacimiento: fecha_nacimiento ? new Date(fecha_nacimiento) : null,
        telefono: telefono || null,
        email: email || null,
        bus_id: bus_id ? parseInt(bus_id) : null,
        // Crear historial educativo si se proporciona
        historial_educativo: historial && historial.length > 0
          ? {
              create: historial.map(h => ({
                nivel: h.nivel,
                institucion: h.institucion || null,
                titulo: h.titulo || null,
                anio_graduacion: h.anio_graduacion ? parseInt(h.anio_graduacion) : null,
              })),
            }
          : undefined,
        // Crear dirección si se proporciona
        direccion: direccion
          ? {
              create: {
                calle: direccion.calle || null,
                zona: direccion.zona ? parseInt(direccion.zona) : null,
                municipio: direccion.municipio || null,
                departamento: direccion.departamento || null,
                telefono_residencia: direccion.telefono_residencia || null,
              },
            }
          : undefined,
      },
      include: {
        historial_educativo: true,
        direccion: true,
        bus: { select: { numero_placa: true } },
      },
    })
    res.status(201).json(piloto)
  } catch (err) { next(err) }
}

// PATCH /api/pilotos/:id/bus — Asignar o desasignar bus
const assignBus = async (req, res, next) => {
  try {
    const { bus_id } = req.body
    const pilotoId = parseInt(req.params.id)

    if (bus_id) {
      const bus = await prisma.bus.findUnique({
        where: { id: parseInt(bus_id) },
        include: { piloto: { select: { id: true, nombres: true, apellidos: true } } },
      })
      if (!bus) return res.status(404).json({ error: 'Bus no encontrado' })
      if (bus.piloto && bus.piloto.id !== pilotoId) {
        return res.status(400).json({
          error: `El bus ya está asignado a ${bus.piloto.nombres} ${bus.piloto.apellidos}`,
        })
      }
    }

    const piloto = await prisma.piloto.update({
      where: { id: pilotoId },
      data: { bus_id: bus_id ? parseInt(bus_id) : null },
      include: { bus: { select: { numero_placa: true, modelo: true } } },
    })
    res.json(piloto)
  } catch (err) { next(err) }
}

// PATCH /api/pilotos/:id/estado — Activar o desactivar piloto
const updateEstado = async (req, res, next) => {
  try {
    const { estado } = req.body
    const ESTADOS = ['ACTIVO', 'INACTIVO']
    if (!ESTADOS.includes(estado)) {
      return res.status(400).json({ error: `Estado inválido. Opciones: ${ESTADOS.join(', ')}` })
    }
    const piloto = await prisma.piloto.update({
      where: { id: parseInt(req.params.id) },
      data: { estado },
    })
    res.json(piloto)
  } catch (err) { next(err) }
}

module.exports = { getAll, create, assignBus, updateEstado }
