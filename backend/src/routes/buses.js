const express = require('express')
const router = express.Router()
const ctrl = require('../controllers/busesController')

router.get('/', ctrl.getAll)
router.post('/', ctrl.create)
router.put('/:id/parqueo', ctrl.updateParqueo)
router.put('/:id/pasajeros', ctrl.updatePasajeros)
router.patch('/:id/estado', ctrl.updateEstado)
router.patch('/:id/linea', ctrl.updateLinea)

module.exports = router
