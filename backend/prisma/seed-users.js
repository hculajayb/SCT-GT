// Script independiente: solo crea/verifica los usuarios del sistema.
// Se ejecuta siempre desde el entrypoint, incluso si el seed principal falla.
const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcryptjs')
const prisma = new PrismaClient()

async function main() {
  console.log('👤 Sincronizando usuarios del sistema...')

  const usuariosData = [
    { nombre: 'Administrador',  email: 'admin@transmetro.gt',      password: 'admin123',    rol: 'ADMIN'      },
    { nombre: 'Supervisor GT',  email: 'supervisor@transmetro.gt', password: 'super123',    rol: 'SUPERVISOR' },
    { nombre: 'Operador 01',    email: 'operador@transmetro.gt',   password: 'operador123', rol: 'OPERADOR'   },
    { nombre: 'Lector Demo',    email: 'lector@transmetro.gt',     password: 'lector123',   rol: 'LECTOR'     },
  ]

  for (const u of usuariosData) {
    const hash = await bcrypt.hash(u.password, 10)
    await prisma.usuario.upsert({
      where:  { email: u.email },
      update: {},
      create: { nombre: u.nombre, email: u.email, password: hash, rol: u.rol },
    })
    console.log(`   ✅ ${u.rol.padEnd(12)} — ${u.email}`)
  }

  console.log('✅ Usuarios sincronizados exitosamente')
}

main()
  .catch(e => { console.error('❌ Error en seed-users:', e.message); process.exit(1) })
  .finally(() => prisma.$disconnect())
