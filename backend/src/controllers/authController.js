const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const prisma = require('../utils/prismaClient')

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body
    if (!email || !password) {
      return res.status(400).json({ error: 'Email y contraseña son requeridos' })
    }

    const user = await prisma.usuario.findUnique({ where: { email: email.toLowerCase().trim() } })
    if (!user || !user.activo) {
      return res.status(401).json({ error: 'Credenciales inválidas' })
    }

    const valid = await bcrypt.compare(password, user.password)
    if (!valid) {
      return res.status(401).json({ error: 'Credenciales inválidas' })
    }

    const payload = { id: user.id, email: user.email, rol: user.rol, nombre: user.nombre }
    const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '8h' })

    res.json({
      token,
      user: { id: user.id, nombre: user.nombre, email: user.email, rol: user.rol },
    })
  } catch (err) {
    next(err)
  }
}

// Retorna el perfil del usuario autenticado (req.user viene del middleware)
const me = (req, res) => {
  res.json(req.user)
}

// Cambio de contraseña del propio usuario
const changeMyPassword = async (req, res, next) => {
  try {
    const { passwordActual, passwordNuevo } = req.body
    if (!passwordActual || !passwordNuevo) {
      return res.status(400).json({ error: 'Se requieren contraseña actual y nueva' })
    }
    if (passwordNuevo.length < 6) {
      return res.status(400).json({ error: 'La contraseña nueva debe tener al menos 6 caracteres' })
    }

    const user = await prisma.usuario.findUnique({ where: { id: req.user.id } })
    const valid = await bcrypt.compare(passwordActual, user.password)
    if (!valid) {
      return res.status(401).json({ error: 'Contraseña actual incorrecta' })
    }

    const hash = await bcrypt.hash(passwordNuevo, 10)
    await prisma.usuario.update({ where: { id: req.user.id }, data: { password: hash } })
    res.json({ message: 'Contraseña actualizada exitosamente' })
  } catch (err) {
    next(err)
  }
}

module.exports = { login, me, changeMyPassword }
