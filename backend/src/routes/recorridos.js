const express = require('express')
const router = express.Router()
const ctrl = require('../controllers/recorridosController')
const { requireRole } = require('../middlewares/auth')

router.get('/recientes',     ctrl.getRecientes)
router.get('/bus/:id',      ctrl.getByBus)
router.get('/estacion/:id', ctrl.getByEstacion)
router.post('/',            requireRole('OPERADOR'), ctrl.create)
router.put('/:id',          requireRole('ADMIN'),    ctrl.update)
router.delete('/:id',       requireRole('ADMIN'),    ctrl.remove)

module.exports = router
