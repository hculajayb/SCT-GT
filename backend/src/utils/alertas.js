// ============================================================
// Lógica de alertas de capacidad — Reglas de negocio 13 y 14
// ============================================================
const prisma = require('./prismaClient')

/**
 * RN-06: Si el bus supera el 50% de su capacidad → SOBRECAPACIDAD (alerta de refuerzo).
 * Se genera la alerta sin importar si se proporciona estación o no.
 * Si el bus baja del umbral, las alertas activas se resuelven automáticamente.
 */
async function checkSobrecapacidad(busId, estacionId) {
  const bus = await prisma.bus.findUnique({ where: { id: parseInt(busId) } })
  if (!bus) return null

  // Umbral: 50% de capacidad máxima (RN-06 del Análisis de Requerimientos oficial)
  const umbral = bus.capacidad_max_pasajeros * 0.5
  const pct = Math.round((bus.pasajeros_actuales / bus.capacidad_max_pasajeros) * 100)

  if (bus.pasajeros_actuales > umbral) {
    const estacion = estacionId
      ? await prisma.estacion.findUnique({ where: { id: parseInt(estacionId) } }).catch(() => null)
      : null

    // Evitar duplicados: no crear si ya hay una alerta activa para este bus
    const alertaExistente = await prisma.alertaCapacidad.findFirst({
      where: { bus_id: bus.id, tipo: 'SOBRECAPACIDAD', activa: true },
    })

    if (!alertaExistente) {
      const alerta = await prisma.alertaCapacidad.create({
        data: {
          bus_id: bus.id,
          estacion_id: estacion?.id ?? null,
          tipo: 'SOBRECAPACIDAD',
          mensaje: `Aforo al ${pct}%: El bus ${bus.numero_placa} supera el 50% de su capacidad (${bus.pasajeros_actuales}/${bus.capacidad_max_pasajeros} pasajeros).${estacion ? ` Estación: "${estacion.nombre}".` : ''} Se requiere enviar unidad de refuerzo.`,
          activa: true,
        },
      })
      console.log(`🔴 Alerta SOBRECAPACIDAD (refuerzo): Bus ${bus.numero_placa} al ${pct}%`)
      return alerta
    }
  } else {
    // El bus bajó del umbral → resolver alertas de sobrecapacidad activas
    const resueltas = await prisma.alertaCapacidad.updateMany({
      where: { bus_id: bus.id, tipo: 'SOBRECAPACIDAD', activa: true },
      data: { activa: false, resuelta_at: new Date() },
    })
    if (resueltas.count > 0) {
      console.log(`✅ Alerta de refuerzo resuelta: Bus ${bus.numero_placa} ahora al ${pct}%`)
    }
  }
  return null
}

/**
 * Regla 14: Si un bus lleva <25% de su capacidad → ESPERA_EXTENDIDA
 * (debe esperar 5 minutos extra en cada estación).
 * Se resuelve automáticamente cuando el bus supera el 25%.
 */
async function checkEsperaExtendida(busId) {
  const bus = await prisma.bus.findUnique({ where: { id: parseInt(busId) } })
  if (!bus) return null

  const porcentaje = bus.capacidad_max_pasajeros > 0
    ? (bus.pasajeros_actuales / bus.capacidad_max_pasajeros) * 100
    : 0

  if (porcentaje < 25) {
    const alertaExistente = await prisma.alertaCapacidad.findFirst({
      where: { bus_id: bus.id, tipo: 'ESPERA_EXTENDIDA', activa: true },
    })

    if (!alertaExistente) {
      const alerta = await prisma.alertaCapacidad.create({
        data: {
          bus_id: bus.id,
          tipo: 'ESPERA_EXTENDIDA',
          mensaje: `Espera extendida: El bus ${bus.numero_placa} lleva ${bus.pasajeros_actuales} pasajeros (${porcentaje.toFixed(1)}% de capacidad ${bus.capacidad_max_pasajeros}). Debe esperar 5 minutos adicionales en cada estación.`,
          activa: true,
        },
      })
      console.log(`🟡 Alerta ESPERA_EXTENDIDA: Bus ${bus.numero_placa} al ${porcentaje.toFixed(1)}%`)
      return alerta
    }
  } else {
    // Superó el 25% → resolver alertas de espera extendida activas
    const resueltas = await prisma.alertaCapacidad.updateMany({
      where: { bus_id: bus.id, tipo: 'ESPERA_EXTENDIDA', activa: true },
      data: { activa: false, resuelta_at: new Date() },
    })
    if (resueltas.count > 0) {
      console.log(`✅ Espera extendida resuelta: Bus ${bus.numero_placa} al ${porcentaje.toFixed(1)}%`)
    }
  }
  return null
}

/**
 * Escanea todos los buses activos y genera/resuelve alertas según su estado actual.
 * Se llama al inicio del servidor para sincronizar alertas con el estado real de la BD.
 */
async function sincronizarAlertas() {
  try {
    const buses = await prisma.bus.findMany({ where: { estado: 'ACTIVO' } })
    let generadas = 0

    for (const bus of buses) {
      const [s, e] = await Promise.all([
        checkSobrecapacidad(bus.id, null),
        checkEsperaExtendida(bus.id),
      ])
      if (s || e) generadas++
    }

    console.log(`🔍 Sincronización de alertas completada: ${buses.length} buses revisados, ${generadas} alertas nuevas generadas`)
  } catch (err) {
    console.error('⚠️  Error en sincronización de alertas:', err.message)
  }
}

module.exports = { checkSobrecapacidad, checkEsperaExtendida, sincronizarAlertas }
