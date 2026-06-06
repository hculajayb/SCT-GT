const express = require('express')
const router = express.Router()
const ctrl = require('../controllers/alertasController')

router.get('/', ctrl.getAll)
router.post('/resolver/:id', ctrl.resolver)

module.exports = router
