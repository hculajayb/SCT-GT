const express = require('express')
const router = express.Router()
const ctrl = require('../controllers/lineasController')
const horariosCtrl = require('../controllers/horariosController')
const { requireRole } = require('../middlewares/auth')

router.get('/', ctrl.getAll)
router.get('/:id', ctrl.getById)
router.get('/:id/estaciones', ctrl.getEstaciones)
router.get('/:id/buses', ctrl.getBuses)
router.get('/:id/distancia', ctrl.getDistancia)
router.get('/:id/horarios', horariosCtrl.getByLinea)

router.post('/', requireRole('SUPERVISOR'), ctrl.create)
router.put('/:id', requireRole('SUPERVISOR'), ctrl.update)
router.delete('/:id', requireRole('ADMIN'), ctrl.remove)

// RF-05: Guardar/actualizar horarios de la línea
router.put('/:id/horarios', requireRole('SUPERVISOR'), horariosCtrl.upsertByLinea)

module.exports = router
