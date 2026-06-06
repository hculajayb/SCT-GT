-- CreateEnum
CREATE TYPE "TipoAcceso" AS ENUM ('ENTRADA', 'SALIDA', 'MIXTO');

-- CreateEnum
CREATE TYPE "EstadoBus" AS ENUM ('ACTIVO', 'INACTIVO', 'MANTENIMIENTO');

-- CreateEnum
CREATE TYPE "EstadoPiloto" AS ENUM ('ACTIVO', 'INACTIVO', 'SUSPENDIDO');

-- CreateEnum
CREATE TYPE "NivelEducativo" AS ENUM ('PRIMARIA', 'BASICO', 'DIVERSIFICADO', 'UNIVERSITARIO', 'POSTGRADO');

-- CreateEnum
CREATE TYPE "Turno" AS ENUM ('DIURNO', 'NOCTURNO', 'COMPLETO');

-- CreateEnum
CREATE TYPE "TipoAlerta" AS ENUM ('SOBRECAPACIDAD', 'ESPERA_EXTENDIDA');

-- CreateEnum
CREATE TYPE "RolUsuario" AS ENUM ('ADMIN', 'SUPERVISOR', 'OPERADOR', 'LECTOR');

-- CreateTable
CREATE TABLE "municipalidad" (
    "id" SERIAL NOT NULL,
    "nombre" VARCHAR(150) NOT NULL,
    "departamento" VARCHAR(100) NOT NULL DEFAULT 'Guatemala',
    "telefono" VARCHAR(20),
    "direccion" VARCHAR(255),
    "creado_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "municipalidad_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "linea" (
    "id" SERIAL NOT NULL,
    "numero" INTEGER NOT NULL,
    "nombre" VARCHAR(200) NOT NULL,
    "origen" VARCHAR(150) NOT NULL,
    "destino" VARCHAR(150) NOT NULL,
    "distancia_total_km" DECIMAL(8,2),
    "activa" BOOLEAN NOT NULL DEFAULT true,
    "municipalidad_id" INTEGER NOT NULL,
    "creado_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "linea_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "estacion" (
    "id" SERIAL NOT NULL,
    "nombre" VARCHAR(150) NOT NULL,
    "zona" INTEGER NOT NULL,
    "direccion" VARCHAR(255),
    "capacidad_max_pasajeros" INTEGER NOT NULL DEFAULT 200,
    "tiene_parqueo" BOOLEAN NOT NULL DEFAULT false,
    "municipalidad_id" INTEGER NOT NULL,
    "creado_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "estacion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "linea_estacion" (
    "id" SERIAL NOT NULL,
    "linea_id" INTEGER NOT NULL,
    "estacion_id" INTEGER NOT NULL,
    "orden_secuencia" INTEGER NOT NULL,
    "distancia_desde_anterior_km" DECIMAL(6,2),
    "creado_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "linea_estacion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "acceso" (
    "id" SERIAL NOT NULL,
    "nombre" VARCHAR(100) NOT NULL,
    "descripcion" TEXT,
    "tipo" "TipoAcceso" NOT NULL DEFAULT 'MIXTO',
    "estacion_id" INTEGER NOT NULL,
    "creado_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "acceso_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "parqueo" (
    "id" SERIAL NOT NULL,
    "nombre" VARCHAR(100) NOT NULL,
    "capacidad" INTEGER NOT NULL DEFAULT 10,
    "estacion_id" INTEGER NOT NULL,
    "creado_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "parqueo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bus" (
    "id" SERIAL NOT NULL,
    "numero_placa" VARCHAR(20) NOT NULL,
    "capacidad_max_pasajeros" INTEGER NOT NULL DEFAULT 80,
    "pasajeros_actuales" INTEGER NOT NULL DEFAULT 0,
    "estado" "EstadoBus" NOT NULL DEFAULT 'ACTIVO',
    "modelo" VARCHAR(100),
    "anio" INTEGER,
    "linea_id" INTEGER,
    "parqueo_id" INTEGER NOT NULL,
    "creado_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "bus_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "piloto" (
    "id" SERIAL NOT NULL,
    "nombres" VARCHAR(100) NOT NULL,
    "apellidos" VARCHAR(100) NOT NULL,
    "dpi" VARCHAR(20) NOT NULL,
    "fecha_nacimiento" DATE,
    "telefono" VARCHAR(20),
    "email" VARCHAR(150),
    "estado" "EstadoPiloto" NOT NULL DEFAULT 'ACTIVO',
    "bus_id" INTEGER,
    "creado_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "piloto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "historial_educativo" (
    "id" SERIAL NOT NULL,
    "piloto_id" INTEGER NOT NULL,
    "nivel" "NivelEducativo" NOT NULL,
    "institucion" VARCHAR(200),
    "titulo" VARCHAR(200),
    "anio_graduacion" INTEGER,
    "creado_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "historial_educativo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "direccion_piloto" (
    "id" SERIAL NOT NULL,
    "piloto_id" INTEGER NOT NULL,
    "calle" VARCHAR(255),
    "zona" INTEGER,
    "municipio" VARCHAR(100),
    "departamento" VARCHAR(100),
    "telefono_residencia" VARCHAR(20),
    "creado_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "direccion_piloto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "guardia_seguridad" (
    "id" SERIAL NOT NULL,
    "nombres" VARCHAR(100) NOT NULL,
    "apellidos" VARCHAR(100) NOT NULL,
    "dpi" VARCHAR(20) NOT NULL,
    "turno" "Turno" NOT NULL DEFAULT 'DIURNO',
    "acceso_id" INTEGER NOT NULL,
    "creado_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "guardia_seguridad_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "operador" (
    "id" SERIAL NOT NULL,
    "nombres" VARCHAR(100) NOT NULL,
    "apellidos" VARCHAR(100) NOT NULL,
    "dpi" VARCHAR(20) NOT NULL,
    "telefono" VARCHAR(20),
    "email" VARCHAR(150),
    "turno" "Turno" NOT NULL DEFAULT 'DIURNO',
    "estacion_id" INTEGER NOT NULL,
    "creado_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "operador_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pc_trabajo" (
    "id" SERIAL NOT NULL,
    "codigo" VARCHAR(50) NOT NULL,
    "ip_address" VARCHAR(45),
    "sistema_operativo" VARCHAR(100),
    "estacion_id" INTEGER NOT NULL,
    "operador_id" INTEGER,
    "creado_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pc_trabajo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "alerta_capacidad" (
    "id" SERIAL NOT NULL,
    "bus_id" INTEGER NOT NULL,
    "estacion_id" INTEGER,
    "tipo" "TipoAlerta" NOT NULL,
    "mensaje" TEXT NOT NULL,
    "activa" BOOLEAN NOT NULL DEFAULT true,
    "creada_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resuelta_at" TIMESTAMP(3),

    CONSTRAINT "alerta_capacidad_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "usuario" (
    "id" SERIAL NOT NULL,
    "nombre" VARCHAR(100) NOT NULL,
    "email" VARCHAR(150) NOT NULL,
    "password" VARCHAR(255) NOT NULL,
    "rol" "RolUsuario" NOT NULL DEFAULT 'LECTOR',
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "creado_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "usuario_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "municipalidad_nombre_key" ON "municipalidad"("nombre");

-- CreateIndex
CREATE UNIQUE INDEX "linea_numero_key" ON "linea"("numero");

-- CreateIndex
CREATE UNIQUE INDEX "estacion_nombre_key" ON "estacion"("nombre");

-- CreateIndex
CREATE UNIQUE INDEX "linea_estacion_linea_id_orden_secuencia_key" ON "linea_estacion"("linea_id", "orden_secuencia");

-- CreateIndex
CREATE UNIQUE INDEX "linea_estacion_linea_id_estacion_id_key" ON "linea_estacion"("linea_id", "estacion_id");

-- CreateIndex
CREATE UNIQUE INDEX "bus_numero_placa_key" ON "bus"("numero_placa");

-- CreateIndex
CREATE UNIQUE INDEX "piloto_dpi_key" ON "piloto"("dpi");

-- CreateIndex
CREATE UNIQUE INDEX "piloto_bus_id_key" ON "piloto"("bus_id");

-- CreateIndex
CREATE UNIQUE INDEX "direccion_piloto_piloto_id_key" ON "direccion_piloto"("piloto_id");

-- CreateIndex
CREATE UNIQUE INDEX "guardia_seguridad_dpi_key" ON "guardia_seguridad"("dpi");

-- CreateIndex
CREATE UNIQUE INDEX "operador_dpi_key" ON "operador"("dpi");

-- CreateIndex
CREATE UNIQUE INDEX "operador_estacion_id_key" ON "operador"("estacion_id");

-- CreateIndex
CREATE UNIQUE INDEX "pc_trabajo_codigo_key" ON "pc_trabajo"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "pc_trabajo_estacion_id_key" ON "pc_trabajo"("estacion_id");

-- CreateIndex
CREATE UNIQUE INDEX "pc_trabajo_operador_id_key" ON "pc_trabajo"("operador_id");

-- CreateIndex
CREATE UNIQUE INDEX "usuario_email_key" ON "usuario"("email");

-- AddForeignKey
ALTER TABLE "linea" ADD CONSTRAINT "linea_municipalidad_id_fkey" FOREIGN KEY ("municipalidad_id") REFERENCES "municipalidad"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "estacion" ADD CONSTRAINT "estacion_municipalidad_id_fkey" FOREIGN KEY ("municipalidad_id") REFERENCES "municipalidad"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "linea_estacion" ADD CONSTRAINT "linea_estacion_linea_id_fkey" FOREIGN KEY ("linea_id") REFERENCES "linea"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "linea_estacion" ADD CONSTRAINT "linea_estacion_estacion_id_fkey" FOREIGN KEY ("estacion_id") REFERENCES "estacion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "acceso" ADD CONSTRAINT "acceso_estacion_id_fkey" FOREIGN KEY ("estacion_id") REFERENCES "estacion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "parqueo" ADD CONSTRAINT "parqueo_estacion_id_fkey" FOREIGN KEY ("estacion_id") REFERENCES "estacion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bus" ADD CONSTRAINT "bus_linea_id_fkey" FOREIGN KEY ("linea_id") REFERENCES "linea"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bus" ADD CONSTRAINT "bus_parqueo_id_fkey" FOREIGN KEY ("parqueo_id") REFERENCES "parqueo"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "piloto" ADD CONSTRAINT "piloto_bus_id_fkey" FOREIGN KEY ("bus_id") REFERENCES "bus"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "historial_educativo" ADD CONSTRAINT "historial_educativo_piloto_id_fkey" FOREIGN KEY ("piloto_id") REFERENCES "piloto"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "direccion_piloto" ADD CONSTRAINT "direccion_piloto_piloto_id_fkey" FOREIGN KEY ("piloto_id") REFERENCES "piloto"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "guardia_seguridad" ADD CONSTRAINT "guardia_seguridad_acceso_id_fkey" FOREIGN KEY ("acceso_id") REFERENCES "acceso"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "operador" ADD CONSTRAINT "operador_estacion_id_fkey" FOREIGN KEY ("estacion_id") REFERENCES "estacion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pc_trabajo" ADD CONSTRAINT "pc_trabajo_estacion_id_fkey" FOREIGN KEY ("estacion_id") REFERENCES "estacion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pc_trabajo" ADD CONSTRAINT "pc_trabajo_operador_id_fkey" FOREIGN KEY ("operador_id") REFERENCES "operador"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "alerta_capacidad" ADD CONSTRAINT "alerta_capacidad_bus_id_fkey" FOREIGN KEY ("bus_id") REFERENCES "bus"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "alerta_capacidad" ADD CONSTRAINT "alerta_capacidad_estacion_id_fkey" FOREIGN KEY ("estacion_id") REFERENCES "estacion"("id") ON DELETE SET NULL ON UPDATE CASCADE;
