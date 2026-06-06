const express = require('express')
const router = express.Router()
const ctrl = require('../controllers/municipalidadesController')
const { requireRole } = require('../middlewares/auth')

router.get('/', ctrl.getAll)
router.post('/', requireRole('ADMIN'), ctrl.create)

module.exports = router
