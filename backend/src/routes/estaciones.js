const express = require('express')
const router = express.Router()
const ctrl = require('../controllers/estacionesController')
const { requireRole } = require('../middlewares/auth')

router.get('/', ctrl.getAll)
router.get('/:id', ctrl.getById)
router.get('/:id/accesos', ctrl.getAccesos)
router.get('/:id/buses-en-ruta', ctrl.getBusesEnRuta)

router.post('/', requireRole('SUPERVISOR'), ctrl.create)
router.put('/:id', requireRole('SUPERVISOR'), ctrl.update)
router.patch('/:id/coords', requireRole('SUPERVISOR'), ctrl.updateCoords)
router.delete('/:id', requireRole('ADMIN'), ctrl.remove)

module.exports = router
