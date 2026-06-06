const express = require('express')
const router = express.Router()
const ctrl = require('../controllers/reportesController')

router.get('/estaciones', ctrl.reporteEstaciones)
router.get('/lineas', ctrl.reporteLineas)
router.get('/buses-por-linea/:id', ctrl.reporteBusesPorLinea)
router.get('/pilotos', ctrl.reportePilotos)
router.get('/alertas', ctrl.reporteAlertas)

module.exports = router
