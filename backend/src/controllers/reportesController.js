const prisma = require('../utils/prismaClient')

// GET /api/reportes/estaciones — Reporte de estaciones con líneas y guardias
const reporteEstaciones = async (req, res, next) => {
  try {
    const estaciones = await prisma.estacion.findMany({
      include: {
        municipalidad: { select: { nombre: true } },
        operador: { select: { nombres: true, apellidos: true } },
        accesos: {
          include: { guardias: true },
        },
        lineas: {
          include: { linea: { select: { numero: true, nombre: true } } },
        },
      },
      orderBy: { nombre: 'asc' },
    })

    // Formatear para reporte
    const reporte = estaciones.map(est => ({
      id: est.id,
      nombre: est.nombre,
      zona: est.zona,
      direccion: est.direccion,
      capacidad_max_pasajeros: est.capacidad_max_pasajeros,
      tiene_parqueo: est.tiene_parqueo,
      municipalidad_nombre: est.municipalidad?.nombre,
      operador_nombre: est.operador ? `${est.operador.nombres} ${est.operador.apellidos}` : null,
      total_guardias: est.accesos.reduce((sum, acc) => sum + acc.guardias.length, 0),
      total_accesos: est.accesos.length,
      lineas: est.lineas.map(le => ({ numero: le.linea.numero, nombre: le.linea.nombre })),
    }))

    res.json(reporte)
  } catch (err) { next(err) }
}

// GET /api/reportes/lineas — Reporte de líneas con buses y distancias
const reporteLineas = async (req, res, next) => {
  try {
    const lineas = await prisma.linea.findMany({
      include: {
        municipalidad: { select: { nombre: true } },
        _count: { select: { estaciones: true, buses: true } },
        buses: { select: { estado: true } },
      },
      orderBy: { numero: 'asc' },
    })

    const reporte = lineas.map(linea => ({
      id: linea.id,
      numero: linea.numero,
      nombre: linea.nombre,
      origen: linea.origen,
      destino: linea.destino,
      distancia_total_km: linea.distancia_total_km,
      activa: linea.activa,
      municipalidad_nombre: linea.municipalidad?.nombre,
      total_estaciones: linea._count.estaciones,
      total_buses: linea._count.buses,
      buses_activos: linea.buses.filter(b => b.estado === 'ACTIVO').length,
    }))

    res.json(reporte)
  } catch (err) { next(err) }
}

// GET /api/reportes/buses-por-linea/:id
const reporteBusesPorLinea = async (req, res, next) => {
  try {
    const linea = await prisma.linea.findUniqueOrThrow({
      where: { id: parseInt(req.params.id) },
      select: { numero: true, nombre: true },
    })

    const buses = await prisma.bus.findMany({
      where: { linea_id: parseInt(req.params.id) },
      include: {
        parqueo: { select: { nombre: true, estacion: { select: { nombre: true } } } },
        piloto: { select: { nombres: true, apellidos: true, dpi: true } },
      },
      orderBy: { numero_placa: 'asc' },
    })

    res.json(buses)
  } catch (err) { next(err) }
}

// GET /api/reportes/pilotos — Reporte completo de pilotos
const reportePilotos = async (req, res, next) => {
  try {
    const pilotos = await prisma.piloto.findMany({
      include: {
        bus: { select: { numero_placa: true, modelo: true, linea: { select: { numero: true, nombre: true } } } },
        historial_educativo: { orderBy: { anio_graduacion: 'desc' } },
        direccion: true,
      },
      orderBy: { apellidos: 'asc' },
    })

    const reporte = pilotos.map(p => ({
      id: p.id,
      nombres: p.nombres,
      apellidos: p.apellidos,
      dpi: p.dpi,
      telefono: p.telefono,
      email: p.email,
      estado: p.estado,
      bus_placa: p.bus?.numero_placa ?? null,
      bus_modelo: p.bus?.modelo ?? null,
      linea_numero: p.bus?.linea?.numero ?? null,
      linea_nombre: p.bus?.linea?.nombre ?? null,
      nivel_educativo_max: p.historial_educativo?.[0]?.nivel ?? null,
      total_niveles: p.historial_educativo?.length ?? 0,
      municipio: p.direccion?.municipio ?? null,
      departamento: p.direccion?.departamento ?? null,
    }))

    res.json(reporte)
  } catch (err) { next(err) }
}

// GET /api/reportes/alertas — Historial de alertas (activas e inactivas)
const reporteAlertas = async (req, res, next) => {
  try {
    const alertas = await prisma.alertaCapacidad.findMany({
      include: {
        bus: { select: { numero_placa: true, capacidad_max_pasajeros: true } },
        estacion: { select: { nombre: true, zona: true } },
      },
      orderBy: { creada_at: 'desc' },
      take: 200,
    })

    res.json(alertas)
  } catch (err) { next(err) }
}

module.exports = { reporteEstaciones, reporteLineas, reporteBusesPorLinea, reportePilotos, reporteAlertas }
