# Sistema de Control Transmetro Guatemala

**TechieGT** | Proyecto Final — Ingeniería del Software  
**Cliente:** Municipalidad de Guatemala

Sistema web completo para la gestión y control de las líneas del Transmetro de la Ciudad de Guatemala.

## Stack Tecnológico

| Capa | Tecnología |
|------|-----------|
| Backend | Node.js 18 + Express 4 |
| ORM | Prisma 5 |
| Base de datos | PostgreSQL 15 |
| Frontend | React 18 + Vite + Tailwind CSS 3 |
| Autenticación | JWT |
| Contenedores | Docker + Docker Compose |

---

## Estructura del Proyecto

```
transmetro-system/
├── backend/
│   ├── src/
│   │   ├── routes/          ← Definición de endpoints
│   │   ├── controllers/     ← Lógica de negocio
│   │   ├── middlewares/     ← Auth, error handler
│   │   └── utils/           ← Prisma client, alertas
│   ├── prisma/
│   │   ├── schema.prisma    ← Modelo de datos
│   │   └── seed.js          ← Datos iniciales reales
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── pages/           ← Vistas principales
│   │   ├── components/      ← Componentes reutilizables
│   │   └── services/        ← Llamadas a la API
│   └── package.json
├── docs/                    ← Documentación del proyecto
├── database/
│   └── schema.sql           ← DDL completo PostgreSQL
├── docker-compose.yml
└── .env.example