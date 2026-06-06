const prisma = require('../utils/prismaClient')

// GET /api/lineas/:id/horarios
const getByLinea = async (req, res, next) => {
  try {
    const linea_id = parseInt(req.params.id)
    const horarios = await prisma.horarioLinea.findMany({
      where: { linea_id },
      orderBy: { tipo_dia: 'asc' },
    })
    res.json(horarios)
  } catch (err) { next(err) }
}

// PUT /api/lineas/:id/horarios — Upsert de los 3 horarios de la línea
const upsertByLinea = async (req, res, next) => {
  try {
    const linea_id = parseInt(req.params.id)
    const { horarios } = req.body

    if (!Array.isArray(horarios) || horarios.length === 0) {
      return res.status(400).json({ error: 'Se requiere un array "horarios" con los horarios a guardar' })
    }

    const TIPOS_VALIDOS = ['HABIL', 'SABADO', 'DOMINGO_FESTIVO']
    const HORA_RE = /^([0-1][0-9]|2[0-3]):[0-5][0-9]$/

    for (const h of horarios) {
      if (!TIPOS_VALIDOS.includes(h.tipo_dia)) {
        return res.status(400).json({ error: `tipo_dia inválido: ${h.tipo_dia}. Válidos: ${TIPOS_VALIDOS.join(', ')}` })
      }
      if (!HORA_RE.test(h.hora_inicio) || !HORA_RE.test(h.hora_fin)) {
        return res.status(400).json({ error: 'hora_inicio y hora_fin deben tener formato HH:MM' })
      }
    }

    // Verificar que la línea existe
    await prisma.linea.findUniqueOrThrow({ where: { id: linea_id } })

    const resultados = await Promise.all(
      horarios.map(h =>
        prisma.horarioLinea.upsert({
          where: { linea_id_tipo_dia: { linea_id, tipo_dia: h.tipo_dia } },
          update: { hora_inicio: h.hora_inicio, hora_fin: h.hora_fin },
          create: { linea_id, tipo_dia: h.tipo_dia, hora_inicio: h.hora_inicio, hora_fin: h.hora_fin },
        })
      )
    )

    await prisma.logAuditoria.create({
      data: {
        usuario_id: req.user?.id ?? null,
        usuario_nombre: req.user?.nombre ?? null,
        accion: 'MODIFICAR',
        tabla_afectada: 'horario_linea',
        registro_id: linea_id,
        descripcion: `Horarios de línea ID ${linea_id} actualizados (${horarios.length} registros)`,
      },
    })

    res.json(resultados)
  } catch (err) { next(err) }
}

module.exports = { getByLinea, upsertByLinea }
