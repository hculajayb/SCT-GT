const express = require('express')
const router = express.Router()
const { getAll, create, updateRol, toggleActivo, resetPassword } = require('../controllers/usuariosController')
const { authMiddleware, requireRole } = require('../middlewares/auth')

// Todas las rutas de usuarios requieren autenticación y rol ADMIN
router.use(authMiddleware, requireRole('ADMIN'))

router.get('/',                      getAll)
router.post('/',                     create)
router.patch('/:id/rol',             updateRol)
router.patch('/:id/toggle-activo',   toggleActivo)
router.put('/:id/password',          resetPassword)

module.exports = router
