const express = require('express')
const router = express.Router()
const { login, me, changeMyPassword } = require('../controllers/authController')
const { authMiddleware } = require('../middlewares/auth')

// POST /api/auth/login — público
router.post('/login', login)

// GET  /api/auth/me — requiere token
router.get('/me', authMiddleware, me)

// PUT  /api/auth/password — cambio de contraseña propio
router.put('/password', authMiddleware, changeMyPassword)

module.exports = router
