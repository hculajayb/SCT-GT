// ============================================================
// SEED — Transmetro Guatemala
// Fuente: Mapa oficial Transmetro Ciudad de Guatemala, Nov 2024
// ============================================================
const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcryptjs')
const prisma = new PrismaClient()

// Extrae el número de zona desde una dirección ("zona 6" → 6)
function extractZona(direccion) {
  const match = direccion.match(/zona\s+(\d+)/i)
  return match ? parseInt(match[1]) : 1
}

// Convierte la URL de Google Maps viewer a embed
function toEmbedUrl(viewerUrl) {
  return viewerUrl
    .replace('/viewer?', '/embed?')
    .replace('&femb=1', '')
    .replace('femb=1&', '')
}

async function main() {
  console.log('🌱 Iniciando seed oficial Transmetro Guatemala (Nov 2024)...')

  // ─────────────────────────────────────────────────────────
  // LIMPIEZA — Borrar datos anteriores en orden inverso de FK
  // ─────────────────────────────────────────────────────────
  console.log('🗑️  Limpiando datos anteriores...')
  await prisma.logAuditoria.deleteMany()
  await prisma.recorridoBus.deleteMany()
  await prisma.horarioLinea.deleteMany()
  await prisma.alertaCapacidad.deleteMany()
  await prisma.pcTrabajo.deleteMany()
  await prisma.operador.deleteMany()
  await prisma.guardiaSeguridad.deleteMany()
  await prisma.historialEducativo.deleteMany()
  await prisma.direccionPiloto.deleteMany()
  await prisma.piloto.deleteMany()
  await prisma.bus.deleteMany()
  await prisma.parqueo.deleteMany()
  await prisma.acceso.deleteMany()
  await prisma.lineaEstacion.deleteMany()
  await prisma.estacion.deleteMany()
  await prisma.linea.deleteMany()
  await prisma.municipalidad.deleteMany()
  console.log('✅ Limpieza completada')

  // ─────────────────────────────────────────────────────────
  // 1. MUNICIPALIDAD
  // ─────────────────────────────────────────────────────────
  const muni = await prisma.municipalidad.create({
    data: {
      nombre: 'Municipalidad de Guatemala',
      departamento: 'Guatemala',
      telefono: '2285-0000',
      direccion: '21 Calle 6-77 Zona 1, Ciudad de Guatemala',
    },
  })
  console.log('✅ Municipalidad:', muni.nombre)

  // ─────────────────────────────────────────────────────────
  // 2. LÍNEAS (datos oficiales con URLs de Google Maps)
  // ─────────────────────────────────────────────────────────
  const lineasDef = [
    {
      numero: 1,
      nombre: 'Norte-Sur Centro Histórico',
      origen: 'Mercado Central, Zona 1',
      destino: 'Parque Centenario, Zona 1',
      distancia_total_km: 3.2,
      mapa_url: 'https://www.google.com/maps/d/viewer?mid=1FtqnCdWA93KLFeP-OUwlIOQMMz4Hlt4&femb=1&ll=14.636686697478892%2C-90.513784&z=16',
    },
    {
      numero: 2,
      nombre: 'Simeón Cañas',
      origen: 'San José de la Montaña, Zona 2',
      destino: 'Jocotenango, Zona 2',
      distancia_total_km: 2.1,
      mapa_url: 'https://www.google.com/maps/d/viewer?mid=1PBO6JzswSAvHnTIeq_H8x9byg8s4CtY&femb=1&ll=14.65259661022658%2C-90.5115855&z=16',
    },
    {
      numero: 6,
      nombre: 'Parroquia - Santa Teresa',
      origen: 'Parroquia, Zona 6',
      destino: 'Santa Teresa, Zona 1',
      distancia_total_km: 6.4,
      mapa_url: 'https://www.google.com/maps/d/viewer?mid=10g1kggPBBdLXtQe8uktVa7C5MqUgZzI&femb=1&ll=14.651881565816238%2C-90.50029149999999&z=14',
    },
    {
      numero: 7,
      nombre: 'USAC - La Merced',
      origen: 'USAC Periférico, Zona 12',
      destino: 'Santuario de Guadalupe, Zona 1',
      distancia_total_km: 12.8,
      mapa_url: 'https://www.google.com/maps/d/viewer?mid=1OXgeGUJeOdkOHgT2njwDYh6qfDx-oVM&femb=1&ll=14.621132788520907%2C-90.5348465&z=14',
    },
    {
      numero: 12,
      nombre: 'Aguilar Batres',
      origen: 'Plaza Municipal, Zona 1',
      destino: 'Centra Sur, Zona 12',
      distancia_total_km: 10.3,
      mapa_url: 'https://www.google.com/maps/d/viewer?mid=1_8i9Hg4Y-vUg6xIL3IFguG6cW89ZacY&femb=1&ll=14.598154607019687%2C-90.5422255&z=14',
    },
    {
      numero: 13,
      nombre: 'Zona 13 - Centro Histórico',
      origen: 'El Calvario, Zona 1',
      destino: 'Juan Pablo II, Zona 14',
      distancia_total_km: 8.7,
      mapa_url: 'https://www.google.com/maps/d/viewer?mid=1tYEyBE7-b0VIjCt5kSH4m0VEOhjvHNI&femb=1&ll=14.600392122541397%2C-90.520032&z=14',
    },
    {
      numero: 18,
      nombre: 'Atlántida - Centro',
      origen: 'San Martín, Zona 1',
      destino: 'Paraíso, Zona 18',
      distancia_total_km: 18.2,
      mapa_url: 'https://www.google.com/maps/d/viewer?mid=1-OyQubHliUnu5TDN_BykelEkVe5fTio&femb=1&ll=14.644970491640485%2C-90.47917249999998&z=14',
    },
  ]

  const lineasMap = {}
  for (const def of lineasDef) {
    const l = await prisma.linea.create({
      data: { ...def, municipalidad_id: muni.id },
    })
    lineasMap[l.numero] = l
    console.log(`✅ Línea ${l.numero}: ${l.nombre}`)
  }

  // ─────────────────────────────────────────────────────────
  // 3. ESTACIONES POR LÍNEA (fuente oficial Nov 2024)
  // ─────────────────────────────────────────────────────────
  const estacionesPorLinea = {
    1: [
      // Coordenadas GPS reales — 8a Avenida (dirección sur) y 5a Avenida (dirección norte), Zona 1
      { orden: 1, nombre: 'Mercado Central',    direccion: '8° avenida y 6° calle, zona 1',         tiene_parqueo: true,  latitud: 14.64220, longitud: -90.51388 },
      { orden: 2, nombre: 'Correos',            direccion: '8° avenida y 12 calle, zona 1',         tiene_parqueo: false, latitud: 14.63669, longitud: -90.51378 },
      { orden: 3, nombre: 'Beatas de Belén',    direccion: '8° avenida y 15 calle, zona 1',         tiene_parqueo: false, latitud: 14.63422, longitud: -90.51380 },
      { orden: 4, nombre: 'Paseo de las Letras',direccion: '8° avenida y 19 calle, zona 1',         tiene_parqueo: false, latitud: 14.63060, longitud: -90.51374 },
      { orden: 5, nombre: 'Centro Cívico',      direccion: '21 calle y 6° avenida "A", zona 1',     tiene_parqueo: true,  latitud: 14.62870, longitud: -90.51620 },
      { orden: 6, nombre: 'Sur 2',              direccion: '5° avenida y 18 calle, zona 1',         tiene_parqueo: false, latitud: 14.63110, longitud: -90.51650 },
      { orden: 7, nombre: 'Gómez Carrillo',     direccion: '5° avenida y 14 calle, zona 1',         tiene_parqueo: false, latitud: 14.63490, longitud: -90.51644 },
      { orden: 8, nombre: 'San Agustín',        direccion: '5° avenida y 11 calle, zona 1',         tiene_parqueo: false, latitud: 14.63750, longitud: -90.51640 },
      { orden: 9, nombre: 'Parque Centenario',  direccion: '5° avenida y 8° calle, zona 1',         tiene_parqueo: true,  latitud: 14.64010, longitud: -90.51636 },
    ],
    2: [
      { orden: 1, nombre: 'San José de la Montaña', direccion: 'Avenida Simeón Cañas y 6° calle, zona 2',  tiene_parqueo: true  },
      { orden: 2, nombre: 'Hipódromo del Norte',    direccion: 'Avenida Simeón Cañas y 11 calle, zona 2', tiene_parqueo: false },
      { orden: 3, nombre: 'Simeón Cañas',           direccion: 'Avenida Simeón Cañas y 7° calle, zona 2', tiene_parqueo: false },
      { orden: 4, nombre: 'Jocotenango',            direccion: '6° avenida entre 3° y 4° calle, zona 2',  tiene_parqueo: true  },
    ],
    6: [
      { orden: 1,  nombre: 'Parroquia',      direccion: '15 avenida y 3° calle, zona 6',              tiene_parqueo: true  },
      { orden: 2,  nombre: 'IGSS Zona 6',    direccion: '16 avenida y 6° calle, zona 6',              tiene_parqueo: false },
      { orden: 3,  nombre: 'Centro Zona 6',  direccion: '16 avenida y 10° calle, zona 6',             tiene_parqueo: false },
      { orden: 4,  nombre: 'Academia',       direccion: '16 avenida y 15 calle, zona 6',              tiene_parqueo: false },
      { orden: 5,  nombre: 'Cipresales',     direccion: 'Avenida La Pedrera y 18 calle, zona 6',      tiene_parqueo: false },
      { orden: 6,  nombre: 'Proyectos 4-4',  direccion: 'Avenida La Pedrera y 20 calle, zona 6',      tiene_parqueo: false },
      { orden: 7,  nombre: 'Proyectos',      direccion: 'Avenida La Pedrera y 25 calle, zona 6',      tiene_parqueo: true  },
      { orden: 8,  nombre: 'Quintanal',      direccion: '15 avenida y 13 calle, zona 6',              tiene_parqueo: false },
      { orden: 9,  nombre: 'Corpus Christi', direccion: '15 avenida y 10° calle, zona 6',             tiene_parqueo: false },
      { orden: 10, nombre: 'José Martí',     direccion: '14 avenida y 7° calle, zona 6',              tiene_parqueo: false },
      { orden: 11, nombre: 'Santa Teresa',   direccion: '10° avenida y 4° calle, zona 1',             tiene_parqueo: true  },
    ],
    7: [
      { orden: 1,  nombre: 'USAC Periférico',                                 direccion: 'Anillo Periférico y 11 avenida, zona 12',              tiene_parqueo: true  },
      { orden: 2,  nombre: 'Granai (Dir. La Merced)',                          direccion: 'Anillo Periférico y 12 avenida, zona 11',              tiene_parqueo: false },
      { orden: 3,  nombre: 'Granai (Dir. USAC Periférico)',                    direccion: 'Anillo Periférico y 9° avenida A, zona 11',            tiene_parqueo: false },
      { orden: 4,  nombre: 'Rodolfo Robles (Dir. La Merced)',                  direccion: 'Anillo Periférico 20 calle, zona 11',                  tiene_parqueo: false },
      { orden: 5,  nombre: 'Rodolfo Robles (Dir. USAC Periférico)',            direccion: 'Anillo Periférico Diagonal 21 y calle Mariscal, zona 11', tiene_parqueo: false },
      { orden: 6,  nombre: 'CEJUSA (Dir. La Merced)',                          direccion: 'Anillo Periférico y 18 calle, zona 11',                tiene_parqueo: false },
      { orden: 7,  nombre: 'CEJUSA (Dir. USAC Periférico)',                    direccion: 'Anillo Periférico y 17 calle, zona 11',                tiene_parqueo: false },
      { orden: 8,  nombre: 'San Jorge (Dir. La Merced)',                       direccion: 'Anillo Periférico y 21 avenida, zona 11',              tiene_parqueo: false },
      { orden: 9,  nombre: 'San Jorge (Dir. USAC Periférico)',                 direccion: 'Anillo Periférico y 22 avenida, zona 11',              tiene_parqueo: false },
      { orden: 10, nombre: 'Roosevelt (Dir. La Merced)',                       direccion: 'Anillo Periférico y Calzada Roosevelt, zona 11',       tiene_parqueo: false },
      { orden: 11, nombre: 'Roosevelt (Dir. USAC Periférico)',                 direccion: 'Anillo Periférico y Calzada Roosevelt, zona 11',       tiene_parqueo: false },
      { orden: 12, nombre: 'San Juan (Dir. La Merced)',                        direccion: 'Anillo Periférico entre 4° y 6° calles, zona 7',       tiene_parqueo: false },
      { orden: 13, nombre: 'San Juan (Dir. USAC Periférico)',                  direccion: 'Anillo Periférico y 6° calle, zona 7',                 tiene_parqueo: false },
      { orden: 14, nombre: 'Ciudad de Plata II (Dir. La Merced)',              direccion: 'Anillo Periférico y 14 calle, zona 7',                 tiene_parqueo: false },
      { orden: 15, nombre: 'Ciudad de Plata II (Dir. USAC Periférico)',        direccion: 'Anillo Periférico y 13 calle B, zona 7',               tiene_parqueo: false },
      { orden: 16, nombre: 'Villa Linda (Dir. La Merced)',                     direccion: 'Anillo Periférico y 16 calle, zona 7',                 tiene_parqueo: false },
      { orden: 17, nombre: 'Villa Linda (Dir. USAC Periférico)',               direccion: 'Anillo Periférico y 16 calle, zona 7',                 tiene_parqueo: false },
      { orden: 18, nombre: '4 de Febrero (Dir. La Merced)',                    direccion: 'Anillo Periférico y 6° calle, zona 7',                 tiene_parqueo: false },
      { orden: 19, nombre: '4 de Febrero (Dir. USAC Periférico)',              direccion: 'Anillo Periférico y 22 calle, zona 7',                 tiene_parqueo: false },
      { orden: 20, nombre: 'Bethania (Dir. La Merced)',                        direccion: 'Anillo Periférico y 25 calle, zona 7',                 tiene_parqueo: false },
      { orden: 21, nombre: 'Bethania (Dir. USAC Periférico)',                  direccion: 'Anillo Periférico y 13 avenida, zona 7',               tiene_parqueo: false },
      { orden: 22, nombre: 'Incienso (Dir. La Merced)',                        direccion: 'Anillo Periférico y Puente El Incienso, zona 7',       tiene_parqueo: false },
      { orden: 23, nombre: 'Incienso (Dir. USAC Periférico)',                  direccion: 'Anillo Periférico y Puente El Incienso, zona 7',       tiene_parqueo: false },
      { orden: 24, nombre: 'San Juan de Dios',                                 direccion: '9° calle y 2° avenida, zona 1',                        tiene_parqueo: false },
      { orden: 25, nombre: 'Pasaje Aycinena',                                  direccion: '9° calle y 7° avenida, zona 1',                        tiene_parqueo: false },
      { orden: 26, nombre: 'La Merced',                                        direccion: '11 avenida y 4° calle, zona 1',                        tiene_parqueo: false },
      { orden: 27, nombre: 'Cruz Roja',                                        direccion: '4° calle y 8° avenida, zona 1',                        tiene_parqueo: false },
      { orden: 28, nombre: 'Archivo General',                                  direccion: '4° avenida y 7° calle, zona 1',                        tiene_parqueo: false },
      { orden: 29, nombre: 'Santuario de Guadalupe',                           direccion: '8° calle y 1° avenida, zona 1',                        tiene_parqueo: true  },
    ],
    12: [
      { orden: 1,  nombre: 'Plaza Municipal',                    direccion: '6° avenida y 21 calle, zona 1',                    tiene_parqueo: true  },
      { orden: 2,  nombre: 'Plaza Barrios',                      direccion: '6° avenida y 18 calle, zona 1',                    tiene_parqueo: false },
      { orden: 3,  nombre: 'Plaza El Amate',                     direccion: '18 calle y 4° avenida, zona 1',                    tiene_parqueo: false },
      { orden: 4,  nombre: 'Don Bosco',                          direccion: '1° avenida y 26 calle, zona 1',                    tiene_parqueo: false },
      { orden: 5,  nombre: 'Bolívar (Dir. Plaza Barrios)',        direccion: 'Avenida Bolívar y 32 calle, zona 8',               tiene_parqueo: false },
      { orden: 6,  nombre: 'Bolívar (Dir. Centra Sur)',           direccion: 'Avenida Bolívar y 31 calle, zona 3',               tiene_parqueo: false },
      { orden: 7,  nombre: 'Santa Cecilia',                      direccion: 'Avenida Bolívar y 40 calle, zona 8',               tiene_parqueo: false },
      { orden: 8,  nombre: 'Trébol',                             direccion: 'Calzada Aguilar Batres y avenida Bolívar, zona 8', tiene_parqueo: false },
      { orden: 9,  nombre: 'Mariscal (Dir. Centra Sur)',          direccion: 'Calzada Aguilar Batres y 13 calle, zona 12',       tiene_parqueo: false },
      { orden: 10, nombre: 'Mariscal (Dir. Plaza Barrios)',       direccion: 'Calzada Aguilar Batres y 15 calle, zona 12',       tiene_parqueo: false },
      { orden: 11, nombre: 'Reformita (Dir. Centra Sur)',         direccion: 'Calzada Aguilar Batres y 20 calle, zona 12',       tiene_parqueo: false },
      { orden: 12, nombre: 'Reformita (Dir. Plaza Barrios)',      direccion: 'Calzada Aguilar Batres y 21 calle, zona 12',       tiene_parqueo: false },
      { orden: 13, nombre: 'El Carmen',                          direccion: 'Calzada Aguilar Batres y 29 calle, zona 12',       tiene_parqueo: false },
      { orden: 14, nombre: 'Las Charcas (Dir. Centra Sur)',       direccion: 'Calzada Aguilar Batres y 32 calle, zona 12',       tiene_parqueo: false },
      { orden: 15, nombre: 'Las Charcas (Dir. Plaza Barrios)',    direccion: 'Calzada Aguilar Batres y 34 calle, zona 12',       tiene_parqueo: false },
      { orden: 16, nombre: 'Javier',                             direccion: 'Calzada Aguilar Batres y 38 calle, zona 12',       tiene_parqueo: false },
      { orden: 17, nombre: 'Monte María',                        direccion: 'Calzada Aguilar Batres y 46 calle, zona 12',       tiene_parqueo: false },
      { orden: 18, nombre: 'Centra Sur',                         direccion: '21 avenida final, zona 12',                        tiene_parqueo: true  },
    ],
    13: [
      { orden: 1,  nombre: 'El Calvario',            direccion: '6° avenida y 20 calle, zona 1',                    tiene_parqueo: true  },
      { orden: 2,  nombre: '4 Grados Sur',           direccion: '6° avenida y 24 calle, zona 4',                    tiene_parqueo: false },
      { orden: 3,  nombre: 'Terminal',               direccion: '6° avenida y ruta 6, zona 4',                      tiene_parqueo: false },
      { orden: 4,  nombre: 'Exposición',             direccion: '6° avenida y 2° calle, zona 9',                    tiene_parqueo: false },
      { orden: 5,  nombre: 'Industria',              direccion: '6° avenida y 6° calle, zona 9',                    tiene_parqueo: false },
      { orden: 6,  nombre: 'Tívoli',                 direccion: '6° avenida y 10° calle, zona 9',                   tiene_parqueo: false },
      { orden: 7,  nombre: 'Montúfar',               direccion: '6° avenida y 13 calle, zona 9',                    tiene_parqueo: false },
      { orden: 8,  nombre: 'Acueducto',              direccion: 'Avenida Hincapié y 4° calle, zona 13',             tiene_parqueo: false },
      { orden: 9,  nombre: 'Fuerza Aérea',           direccion: 'Avenida Hincapié y 11 calle, zona 13',             tiene_parqueo: false },
      { orden: 10, nombre: 'Hangares',               direccion: 'Avenida Hincapié y 18 calle, zona 13',             tiene_parqueo: false },
      { orden: 11, nombre: 'Plaza Argentina',        direccion: '15 avenida y 11 calle, zona 13',                   tiene_parqueo: false },
      { orden: 12, nombre: 'Los Arcos',              direccion: '7° avenida y 4° calle, zona 13',                   tiene_parqueo: false },
      { orden: 13, nombre: 'Plaza España',           direccion: '7° avenida y 13 calle, zona 9',                    tiene_parqueo: false },
      { orden: 14, nombre: 'IGSS Zona 9',            direccion: '7° avenida y 10° calle, zona 9',                   tiene_parqueo: false },
      { orden: 15, nombre: 'Seis 26',                direccion: '7° avenida y 5° calle, zona 9',                    tiene_parqueo: false },
      { orden: 16, nombre: 'Torre del Reformador',   direccion: '7° avenida y 1° calle, zona 9',                    tiene_parqueo: false },
      { orden: 17, nombre: 'Plaza de la República',  direccion: '7° avenida y ruta 4, zona 4',                      tiene_parqueo: false },
      { orden: 18, nombre: 'Cantón Exposición',      direccion: '7° avenida Ruta 2 y Vía 3, zona 4',                tiene_parqueo: false },
      { orden: 19, nombre: 'Banco de Guatemala',     direccion: '7° avenida y 22 calle, zona 1',                    tiene_parqueo: false },
      { orden: 20, nombre: 'Tipografía',             direccion: '18 calle y 7° avenida, zona 1',                    tiene_parqueo: false },
      { orden: 21, nombre: 'Plaza Berlín',           direccion: 'Plaza Berlín y Avenida Las Américas, zona 13',     tiene_parqueo: false },
      { orden: 22, nombre: 'Juan Pablo II',          direccion: 'Avenida Las Américas y 21 calle, zona 14',         tiene_parqueo: true  },
    ],
    18: [
      { orden: 1, nombre: 'San Martín (Dir. Plaza Barrios)', direccion: '20 avenida y 1° calle, zona 1',                              tiene_parqueo: true  },
      { orden: 2, nombre: 'San Martín (Dir. Atlántida)',     direccion: '1° calle y 18 avenida, zona 1',                              tiene_parqueo: false },
      { orden: 3, nombre: 'Victorias',                       direccion: 'Avenida Las Victorias y 3° calle, zona 6',                   tiene_parqueo: false },
      { orden: 4, nombre: 'Portales',                        direccion: 'Km. 4.5 Carretera al Atlántico, zona 17',                    tiene_parqueo: false },
      { orden: 5, nombre: 'San Rafael',                      direccion: '12 calle y 4° avenida Colonia San Rafael, zona 18',          tiene_parqueo: false },
      { orden: 6, nombre: 'Paraíso',                         direccion: '12 calle y 25 avenida, zona 18',                            tiene_parqueo: true  },
    ],
  }

  // Estaciones de transbordo (compartidas entre líneas)
  const estacionesTransbordo = [
    { nombre: 'Capuchinas',      direccion: '10° avenida y 10° calle, zona 1',         tiene_parqueo: false },
    { nombre: 'Cerro del Carmen',direccion: '1° calle y 13 avenida, entre zonas 1 y 2', tiene_parqueo: false },
    { nombre: 'San Sebastián',   direccion: '3° calle y 6° avenida, zona 1',           tiene_parqueo: true  },
    { nombre: 'Colón',           direccion: '11 avenida y 8° calle, zona 1',           tiene_parqueo: false },
    { nombre: 'Atlántida',       direccion: '11 avenida (Bulevar Álvaro Arzú), zona 18', tiene_parqueo: true },
    { nombre: 'Fegua',           direccion: '18 calle entre 9° y 10° avenida, zona 1', tiene_parqueo: true  },
    { nombre: 'Francos y Monroy',direccion: '11 avenida y 15 calle, zona 1',           tiene_parqueo: false },
  ]

  // ─────────────────────────────────────────────────────────
  // Crear estaciones (todas las de las líneas + transbordo)
  // ─────────────────────────────────────────────────────────
  const estacionesMap = {} // nombre → estacion record

  // Primero las de cada línea
  for (const [numLinea, lista] of Object.entries(estacionesPorLinea)) {
    for (const e of lista) {
      if (!estacionesMap[e.nombre]) {
        const est = await prisma.estacion.create({
          data: {
            nombre: e.nombre,
            zona: extractZona(e.direccion),
            direccion: e.direccion,
            capacidad_max_pasajeros: e.tiene_parqueo ? 350 : 200,
            tiene_parqueo: e.tiene_parqueo,
            latitud:  e.latitud  ?? null,
            longitud: e.longitud ?? null,
            municipalidad_id: muni.id,
          },
        })
        estacionesMap[e.nombre] = est
      }
    }
  }

  // Luego las de transbordo
  for (const e of estacionesTransbordo) {
    if (!estacionesMap[e.nombre]) {
      const est = await prisma.estacion.create({
        data: {
          nombre: e.nombre,
          zona: extractZona(e.direccion),
          direccion: e.direccion,
          capacidad_max_pasajeros: 300,
          tiene_parqueo: e.tiene_parqueo,
          municipalidad_id: muni.id,
        },
      })
      estacionesMap[e.nombre] = est
    }
  }

  const totalEstaciones = Object.keys(estacionesMap).length
  console.log(`✅ ${totalEstaciones} estaciones creadas`)

  // ─────────────────────────────────────────────────────────
  // 4. RELACIONES LÍNEA-ESTACIÓN
  // ─────────────────────────────────────────────────────────
  for (const [numLinea, lista] of Object.entries(estacionesPorLinea)) {
    const linea = lineasMap[parseInt(numLinea)]
    for (const e of lista) {
      const est = estacionesMap[e.nombre]
      if (!est) { console.warn(`⚠️ No encontrada: ${e.nombre}`); continue }
      await prisma.lineaEstacion.create({
        data: {
          linea_id: linea.id,
          estacion_id: est.id,
          orden_secuencia: e.orden,
          distancia_desde_anterior_km: null, // sin datos oficiales de distancias por tramo
        },
      })
    }
  }
  console.log('✅ Relaciones línea-estación creadas')

  // ─────────────────────────────────────────────────────────
  // 5. ACCESOS (1-2 por estación)
  // ─────────────────────────────────────────────────────────
  const accesosMap = {} // estacion_id → [acceso, ...]
  const estacionesList = Object.values(estacionesMap)

  for (let i = 0; i < estacionesList.length; i++) {
    const est = estacionesList[i]
    const esTerminal = est.tiene_parqueo

    if (esTerminal) {
      const a1 = await prisma.acceso.create({ data: { nombre: `Acceso Norte - ${est.nombre}`, tipo: 'ENTRADA', estacion_id: est.id } })
      const a2 = await prisma.acceso.create({ data: { nombre: `Acceso Sur - ${est.nombre}`,  tipo: 'SALIDA',  estacion_id: est.id } })
      accesosMap[est.id] = [a1, a2]
    } else {
      const a = await prisma.acceso.create({ data: { nombre: `Acceso - ${est.nombre}`, tipo: 'MIXTO', estacion_id: est.id } })
      accesosMap[est.id] = [a]
    }
  }
  console.log(`✅ Accesos creados para ${estacionesList.length} estaciones`)

  // ─────────────────────────────────────────────────────────
  // 6. GUARDIAS (1 por acceso)
  // ─────────────────────────────────────────────────────────
  const nombres  = ['Carlos','Pedro','Juan','Miguel','Roberto','Luis','Diego','Andrés','Marcos','Pablo','Héctor','Óscar','Jorge','René','Álvaro']
  const apellidos = ['García','López','Martínez','Rodríguez','Hernández','González','Pérez','Sánchez','Ramírez','Torres','Flores','Ramos']
  let gIdx = 0
  for (const [estId, accs] of Object.entries(accesosMap)) {
    for (const acc of accs) {
      await prisma.guardiaSeguridad.create({
        data: {
          nombres:   nombres[gIdx % nombres.length],
          apellidos: apellidos[gIdx % apellidos.length],
          dpi: `G${String(gIdx).padStart(12, '0')}`,
          turno: ['DIURNO','NOCTURNO','COMPLETO'][gIdx % 3],
          acceso_id: acc.id,
        },
      })
      gIdx++
    }
  }
  console.log(`✅ ${gIdx} guardias creados`)

  // ─────────────────────────────────────────────────────────
  // 7. PARQUEOS (en estaciones con tiene_parqueo = true)
  // ─────────────────────────────────────────────────────────
  const parqueosMap = {} // estacion_id → parqueo
  for (const est of estacionesList) {
    if (est.tiene_parqueo) {
      const p = await prisma.parqueo.create({
        data: { nombre: `Parqueo ${est.nombre}`, capacidad: 60, estacion_id: est.id },
      })
      parqueosMap[est.id] = p
    }
  }
  const parqueosList = Object.values(parqueosMap)
  console.log(`✅ ${parqueosList.length} parqueos creados`)

  // ─────────────────────────────────────────────────────────
  // 8. BUSES (mínimo = nro de estaciones por línea)
  // ─────────────────────────────────────────────────────────
  const modelos = ['Volvo B290R','Mercedes-Benz OF-1722','Scania K310','Marcopolo Gran Viale','Comil Doppio']
  let busIdx = 0

  for (const [numLinea, lista] of Object.entries(estacionesPorLinea)) {
    const linea = lineasMap[parseInt(numLinea)]
    const numBuses = lista.length  // Regla: mínimo = estaciones

    // Parqueo preferido = primero con parqueo en esta línea, si no hay usar rotación global
    const estTerminal = estacionesMap[lista[0].nombre]
    const parqueoLinea = parqueosMap[estTerminal?.id] || parqueosList[busIdx % parqueosList.length]

    for (let i = 0; i < numBuses; i++) {
      const pq = parqueosMap[estTerminal?.id] || parqueosList[(busIdx + i) % parqueosList.length]
      await prisma.bus.create({
        data: {
          numero_placa: `TM-${String(busIdx + 1).padStart(4, '0')}`,
          capacidad_max_pasajeros: 80,
          pasajeros_actuales: Math.floor(Math.random() * 30),
          estado: i < Math.floor(numBuses * 0.8) ? 'ACTIVO' : (Math.random() > 0.5 ? 'INACTIVO' : 'MANTENIMIENTO'),
          modelo: modelos[busIdx % modelos.length],
          anio: 2018 + (busIdx % 7),
          linea_id: linea.id,
          parqueo_id: pq.id,
        },
      })
      busIdx++
    }
  }
  console.log(`✅ ${busIdx} buses creados`)

  // ─────────────────────────────────────────────────────────
  // 9. OPERADORES y PCs (1 por estación)
  // ─────────────────────────────────────────────────────────
  const nombresOp   = ['Ana','María','Laura','Rosa','Carmen','Sofía','Isabel','Elena','Patricia','Verónica','Lucia','Claudia']
  const apellidosOp = ['Juárez','López','Morales','Cifuentes','Barrios','Aguilar','Ramos','Cruz','Vásquez','Lima','Xol','Coj']
  let opIdx = 0

  for (const est of estacionesList) {
    const n = nombresOp[opIdx % nombresOp.length]
    const a = apellidosOp[opIdx % apellidosOp.length]
    const op = await prisma.operador.create({
      data: {
        nombres: n,
        apellidos: a,
        dpi: `O${String(opIdx).padStart(12, '0')}`,
        telefono: `5${String(opIdx + 5000000).padStart(7, '0')}`,
        email: `${n.toLowerCase()}.op${opIdx}@transmetro.gt`,
        turno: opIdx % 2 === 0 ? 'DIURNO' : 'NOCTURNO',
        estacion_id: est.id,
      },
    })
    await prisma.pcTrabajo.create({
      data: {
        codigo: `PC-TM-${String(opIdx + 1).padStart(3, '0')}`,
        ip_address: `192.168.${Math.floor(opIdx / 254) + 1}.${(opIdx % 254) + 1}`,
        sistema_operativo: opIdx % 2 === 0 ? 'Windows 10 Pro' : 'Ubuntu 22.04 LTS',
        estacion_id: est.id,
        operador_id: op.id,
      },
    })
    opIdx++
  }
  console.log(`✅ ${opIdx} operadores y PCs creados`)

  // ─────────────────────────────────────────────────────────
  // 10. PILOTOS
  // ─────────────────────────────────────────────────────────
  const primerBus = await prisma.bus.findFirst({ where: { estado: 'ACTIVO' } })
  const segundoBus = await prisma.bus.findFirst({ where: { estado: 'ACTIVO', id: { not: primerBus?.id } } })

  await prisma.piloto.create({
    data: {
      nombres: 'Eduardo', apellidos: 'Pérez Flores', dpi: '1234567890101',
      telefono: '5555-1234', email: 'e.perez@transmetro.gt',
      bus_id: primerBus?.id || null,
      historial_educativo: { create: [
        { nivel: 'PRIMARIA',      institucion: 'Escuela Nacional El Progreso',    titulo: 'Primaria Completa', anio_graduacion: 1995 },
        { nivel: 'BASICO',        institucion: 'Instituto Básico INEB',           titulo: 'Ciclo Básico',      anio_graduacion: 1998 },
        { nivel: 'DIVERSIFICADO', institucion: 'Instituto Técnico Vocacional',    titulo: 'Perito Contador',   anio_graduacion: 2001 },
      ]},
      direccion: { create: { calle: '3a. Calle 5-23', zona: 6, municipio: 'Guatemala', departamento: 'Guatemala', telefono_residencia: '2222-3333' } },
    },
  })
  await prisma.piloto.create({
    data: {
      nombres: 'Mario Roberto', apellidos: 'Ajú Cuc', dpi: '2345678901012',
      telefono: '5555-2345', email: 'm.aju@transmetro.gt',
      bus_id: segundoBus?.id || null,
      historial_educativo: { create: [
        { nivel: 'PRIMARIA',      institucion: 'Escuela Oficial Rural Mixta',     titulo: 'Primaria',             anio_graduacion: 1998 },
        { nivel: 'BASICO',        institucion: 'Instituto Mixto Nocturno',        titulo: 'Básico',               anio_graduacion: 2001 },
        { nivel: 'DIVERSIFICADO', institucion: 'Colegio Técnico Industrial',      titulo: 'Bachiller Industrial', anio_graduacion: 2004 },
      ]},
      direccion: { create: { calle: '10a. Av. 12-45', zona: 12, municipio: 'Guatemala', departamento: 'Guatemala', telefono_residencia: '2333-4444' } },
    },
  })
  console.log('✅ 2 pilotos creados')

  // ─────────────────────────────────────────────────────────
  // 11. RESUMEN
  // ─────────────────────────────────────────────────────────
  console.log('\n🎉 Seed oficial completado!')
  console.log(`   - 1 municipalidad`)
  console.log(`   - 7 líneas Transmetro (con URLs de Google Maps)`)
  console.log(`   - ${totalEstaciones} estaciones (${totalEstaciones - 7} de líneas + 7 de transbordo)`)
  console.log(`   - ${busIdx} buses`)
  console.log(`   - ${opIdx} operadores y PCs`)
  console.log(`   - ${gIdx} guardias de seguridad`)
  console.log(`   - ${parqueosList.length} parqueos`)
}

main()
  .catch(e => { console.error('❌ Error en seed:', e); process.exit(1) })
  .finally(() => prisma.$disconnect())
