const bcrypt = require('bcryptjs')
const prisma = require('../utils/prismaClient')

const SAFE_SELECT = {
  id: true, nombre: true, email: true,
  rol: true, activo: true, creado_at: true,
}

const getAll = async (req, res, next) => {
  try {
    const users = await prisma.usuario.findMany({
      select: SAFE_SELECT,
      orderBy: { creado_at: 'asc' },
    })
    res.json(users)
  } catch (err) { next(err) }
}

const create = async (req, res, next) => {
  try {
    const { nombre, email, password, rol } = req.body
    if (!nombre?.trim() || !email?.trim() || !password) {
      return res.status(400).json({ error: 'Nombre, email y contraseña son requeridos' })
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'La contraseña debe tener al menos 6 caracteres' })
    }

    const VALID_ROLES = ['ADMIN', 'SUPERVISOR', 'OPERADOR', 'LECTOR']
    const rolAsignado = VALID_ROLES.includes(rol) ? rol : 'LECTOR'

    const hash = await bcrypt.hash(password, 10)
    const user = await prisma.usuario.create({
      data: { nombre: nombre.trim(), email: email.toLowerCase().trim(), password: hash, rol: rolAsignado },
      select: SAFE_SELECT,
    })
    res.status(201).json(user)
  } catch (err) {
    if (err.code === 'P2002') return res.status(409).json({ error: 'El email ya está registrado' })
    next(err)
  }
}

const updateRol = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id)
    const { rol } = req.body

    const VALID_ROLES = ['ADMIN', 'SUPERVISOR', 'OPERADOR', 'LECTOR']
    if (!VALID_ROLES.includes(rol)) {
      return res.status(400).json({ error: 'Rol inválido' })
    }
    if (req.user.id === id) {
      return res.status(400).json({ error: 'No puedes cambiar tu propio rol' })
    }

    const user = await prisma.usuario.update({
      where: { id },
      data: { rol },
      select: SAFE_SELECT,
    })
    res.json(user)
  } catch (err) { next(err) }
}

const toggleActivo = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id)
    if (req.user.id === id) {
      return res.status(400).json({ error: 'No puedes desactivar tu propia cuenta' })
    }

    const current = await prisma.usuario.findUnique({ where: { id } })
    if (!current) return res.status(404).json({ error: 'Usuario no encontrado' })

    const user = await prisma.usuario.update({
      where: { id },
      data: { activo: !current.activo },
      select: SAFE_SELECT,
    })
    res.json(user)
  } catch (err) { next(err) }
}

const resetPassword = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id)
    const { password } = req.body
    if (!password || password.length < 6) {
      return res.status(400).json({ error: 'La contraseña debe tener al menos 6 caracteres' })
    }
    const hash = await bcrypt.hash(password, 10)
    await prisma.usuario.update({ where: { id }, data: { password: hash } })
    res.json({ message: 'Contraseña actualizada' })
  } catch (err) { next(err) }
}

module.exports = { getAll, create, updateRol, toggleActivo, resetPassword }
