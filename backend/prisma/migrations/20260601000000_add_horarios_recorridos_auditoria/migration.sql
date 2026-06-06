-- RF-05: Horarios de servicio por línea
CREATE TYPE "TipoDia" AS ENUM ('HABIL', 'SABADO', 'DOMINGO_FESTIVO');

CREATE TABLE "horario_linea" (
    "id" SERIAL NOT NULL,
    "linea_id" INTEGER NOT NULL,
    "tipo_dia" "TipoDia" NOT NULL,
    "hora_inicio" VARCHAR(5) NOT NULL,
    "hora_fin" VARCHAR(5) NOT NULL,
    "creado_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "horario_linea_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "horario_linea_linea_id_tipo_dia_key" ON "horario_linea"("linea_id", "tipo_dia");

ALTER TABLE "horario_linea" ADD CONSTRAINT "horario_linea_linea_id_fkey"
    FOREIGN KEY ("linea_id") REFERENCES "linea"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- RF-17: Trazabilidad de recorridos de buses
CREATE TABLE "recorrido_bus" (
    "id" SERIAL NOT NULL,
    "bus_id" INTEGER NOT NULL,
    "estacion_id" INTEGER NOT NULL,
    "linea_id" INTEGER,
    "orden_visita" INTEGER NOT NULL,
    "fecha_visita" DATE NOT NULL,
    "hora_llegada" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "pasajeros_registrados" INTEGER NOT NULL DEFAULT 0,
    "creado_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "recorrido_bus_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "recorrido_bus" ADD CONSTRAINT "recorrido_bus_bus_id_fkey"
    FOREIGN KEY ("bus_id") REFERENCES "bus"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "recorrido_bus" ADD CONSTRAINT "recorrido_bus_estacion_id_fkey"
    FOREIGN KEY ("estacion_id") REFERENCES "estacion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "recorrido_bus" ADD CONSTRAINT "recorrido_bus_linea_id_fkey"
    FOREIGN KEY ("linea_id") REFERENCES "linea"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- RNF-07: Log de auditoría
CREATE TABLE "log_auditoria" (
    "id" SERIAL NOT NULL,
    "usuario_id" INTEGER,
    "usuario_nombre" VARCHAR(100),
    "accion" VARCHAR(50) NOT NULL,
    "tabla_afectada" VARCHAR(100) NOT NULL,
    "registro_id" INTEGER,
    "descripcion" TEXT,
    "creado_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "log_auditoria_pkey" PRIMARY KEY ("id")
);
