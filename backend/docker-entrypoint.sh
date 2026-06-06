#!/bin/sh
set -e

echo "⏳ Esperando a que PostgreSQL esté listo..."
until pg_isready -h postgres -U transmetro -d transmetro_db 2>/dev/null; do
  echo "   PostgreSQL no disponible aún, reintentando en 2s..."
  sleep 2
done
echo "✅ PostgreSQL listo!"

echo "📦 Aplicando esquema de base de datos (prisma db push)..."
npx prisma db push --accept-data-loss

echo "🌱 Ejecutando seed con datos del Transmetro..."
node prisma/seed.js || echo "⚠️  Seed principal ya fue ejecutado o falló (continuando...)"

echo "👤 Sincronizando usuarios del sistema..."
node prisma/seed-users.js

echo "🚌 Iniciando servidor API Transmetro Guatemala..."
exec node src/index.js
