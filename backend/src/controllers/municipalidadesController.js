const prisma = require('../utils/prismaClient')

const getAll = async (req, res, next) => {
  try {
    const municipalidades = await prisma.municipalidad.findMany({
      orderBy: { nombre: 'asc' },
    })
    res.json(municipalidades)
  } catch (err) { next(err) }
}

const create = async (req, res, next) => {
  try {
    const { nombre, departamento, telefono, direccion } = req.body
    if (!nombre) return res.status(400).json({ error: 'nombre es requerido' })
    const muni = await prisma.municipalidad.create({
      data: { nombre, departamento: departamento || 'Guatemala', telefono: telefono || null, direccion: direccion || null },
    })
    res.status(201).json(muni)
  } catch (err) {
    if (err.code === 'P2002') return res.status(409).json({ error: 'Ya existe una municipalidad con ese nombre' })
    next(err)
  }
}

module.exports = { getAll, create }
