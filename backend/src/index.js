require('dotenv').config()
const express = require('express')
const cors = require('cors')
const errorHandler = require('./middlewares/errorHandler')
const { authMiddleware } = require('./middlewares/auth')

// Importar rutas
const authRoutes       = require('./routes/auth')
const usuariosRoutes   = require('./routes/usuarios')
const lineasRoutes     = require('./routes/lineas')
const estacionesRoutes = require('./routes/estaciones')
const busesRoutes      = require('./routes/buses')
const pilotosRoutes    = require('./routes/pilotos')
const alertasRoutes    = require('./routes/alertas')
const reportesRoutes   = require('./routes/reportes')
const recorridosRoutes         = require('./routes/recorridos')
const municipalidadesRoutes    = require('./routes/municipalidades')

const app = express()
const PORT = process.env.PORT || 3001

// ============================================================
// Middlewares globales
// ============================================================
app.use(cors({ origin: '*' }))
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// ============================================================
// Rutas públicas (sin autenticación)
// ============================================================
app.use('/api/auth', authRoutes)

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', sistema: 'Transmetro Guatemala API', version: '1.0.0' })
})

// ============================================================
// Rutas protegidas — requieren JWT válido
// ============================================================
app.use(authMiddleware)

app.use('/api/usuarios',   usuariosRoutes)
app.use('/api/lineas',     lineasRoutes)
app.use('/api/estaciones', estacionesRoutes)
app.use('/api/buses',      busesRoutes)
app.use('/api/pilotos',    pilotosRoutes)
app.use('/api/alertas',    alertasRoutes)
app.use('/api/reportes',   reportesRoutes)
app.use('/api/recorridos',      recorridosRoutes)
app.use('/api/municipalidades', municipalidadesRoutes)

// ============================================================
// Manejo de errores
// ============================================================
app.use((req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada' })
})

app.use(errorHandler)

// ============================================================
// Iniciar servidor
// ============================================================
const { sincronizarAlertas } = require('./utils/alertas')

app.listen(PORT, async () => {
  console.log(`🚌 Transmetro Guatemala API corriendo en http://localhost:${PORT}`)
  console.log(`📊 Ambiente: ${process.env.NODE_ENV || 'development'}`)
  // Sincronizar alertas con el estado real de la BD al arrancar
  await sincronizarAlertas()
})

module.exports = app
