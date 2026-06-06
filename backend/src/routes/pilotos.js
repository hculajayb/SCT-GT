const express = require('express')
const router = express.Router()
const ctrl = require('../controllers/pilotosController')

router.get('/', ctrl.getAll)
router.post('/', ctrl.create)
router.patch('/:id/bus', ctrl.assignBus)
router.patch('/:id/estado', ctrl.updateEstado)

module.exports = router
