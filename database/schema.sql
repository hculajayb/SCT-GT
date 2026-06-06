-- ============================================================
-- SISTEMA DE CONTROL TRANSMETRO GUATEMALA
-- TechieGT para Municipalidad de Guatemala
-- Script DDL completo — Base de datos PostgreSQL
-- ============================================================

-- Eliminar tablas en orden inverso para evitar conflictos de FK
DROP TABLE IF EXISTS log_auditoria CASCADE;
DROP TABLE IF EXISTS recorrido_bus CASCADE;
DROP TABLE IF EXISTS horario_linea CASCADE;
DROP TABLE IF EXISTS alerta_capacidad CASCADE;
DROP TABLE IF EXISTS pc_trabajo CASCADE;
DROP TABLE IF EXISTS operador CASCADE;
DROP TABLE IF EXISTS guardia_seguridad CASCADE;
DROP TABLE IF EXISTS historial_educativo CASCADE;
DROP TABLE IF EXISTS direccion_piloto CASCADE;
DROP TABLE IF EXISTS piloto CASCADE;
DROP TABLE IF EXISTS bus CASCADE;
DROP TABLE IF EXISTS parqueo CASCADE;
DROP TABLE IF EXISTS acceso CASCADE;
DROP TABLE IF EXISTS linea_estacion CASCADE;
DROP TABLE IF EXISTS estacion CASCADE;
DROP TABLE IF EXISTS linea CASCADE;
DROP TABLE IF EXISTS municipalidad CASCADE;
DROP TYPE IF EXISTS tipo_dia CASCADE;

-- ============================================================
-- MUNICIPALIDAD
-- Entidad que agrupa líneas y estaciones territorialmente
-- ============================================================
CREATE TABLE municipalidad (
    id          SERIAL PRIMARY KEY,
    nombre      VARCHAR(150) NOT NULL,
    departamento VARCHAR(100) NOT NULL DEFAULT 'Guatemala',
    telefono    VARCHAR(20),
    direccion   VARCHAR(255),
    creado_at   TIMESTAMP DEFAULT NOW(),
    CONSTRAINT uq_municipalidad_nombre UNIQUE (nombre)
);

-- ============================================================
-- LINEA
-- Cada línea de Transmetro con su recorrido
-- ============================================================
CREATE TABLE linea (
    id                  SERIAL PRIMARY KEY,
    numero              INTEGER NOT NULL,
    nombre              VARCHAR(200) NOT NULL,
    origen              VARCHAR(150) NOT NULL,
    destino             VARCHAR(150) NOT NULL,
    distancia_total_km  DECIMAL(8,2),
    activa              BOOLEAN DEFAULT TRUE,
    mapa_url            VARCHAR(500),
    municipalidad_id    INTEGER NOT NULL REFERENCES municipalidad(id) ON DELETE RESTRICT,
    creado_at           TIMESTAMP DEFAULT NOW(),
    CONSTRAINT uq_linea_numero UNIQUE (numero)
);

CREATE INDEX idx_linea_municipalidad ON linea(municipalidad_id);
CREATE INDEX idx_linea_activa ON linea(activa);

-- ============================================================
-- ESTACION
-- Cada parada del sistema Transmetro
-- ============================================================
CREATE TABLE estacion (
    id                      SERIAL PRIMARY KEY,
    nombre                  VARCHAR(150) NOT NULL,
    zona                    INTEGER NOT NULL,
    direccion               VARCHAR(255),
    capacidad_max_pasajeros INTEGER NOT NULL DEFAULT 200,
    tiene_parqueo           BOOLEAN DEFAULT FALSE,
    latitud                 DOUBLE PRECISION,
    longitud                DOUBLE PRECISION,
    municipalidad_id        INTEGER NOT NULL REFERENCES municipalidad(id) ON DELETE RESTRICT,
    creado_at               TIMESTAMP DEFAULT NOW(),
    CONSTRAINT uq_estacion_nombre UNIQUE (nombre),
    CONSTRAINT chk_estacion_capacidad CHECK (capacidad_max_pasajeros > 0),
    CONSTRAINT chk_estacion_zona CHECK (zona >= 1 AND zona <= 25)
);

CREATE INDEX idx_estacion_municipalidad ON estacion(municipalidad_id);
CREATE INDEX idx_estacion_zona ON estacion(zona);

-- ============================================================
-- LINEA_ESTACION
-- Relación N:M entre líneas y estaciones (con orden y distancia)
-- ============================================================
CREATE TABLE linea_estacion (
    id                          SERIAL PRIMARY KEY,
    linea_id                    INTEGER NOT NULL REFERENCES linea(id) ON DELETE CASCADE,
    estacion_id                 INTEGER NOT NULL REFERENCES estacion(id) ON DELETE CASCADE,
    orden_secuencia             INTEGER NOT NULL,
    distancia_desde_anterior_km DECIMAL(6,2),   -- NULL para la primera estación
    creado_at                   TIMESTAMP DEFAULT NOW(),
    CONSTRAINT uq_linea_estacion_orden UNIQUE (linea_id, orden_secuencia),
    CONSTRAINT uq_linea_estacion_pair UNIQUE (linea_id, estacion_id),
    CONSTRAINT chk_orden_positivo CHECK (orden_secuencia >= 1)
);

CREATE INDEX idx_linea_estacion_linea ON linea_estacion(linea_id);
CREATE INDEX idx_linea_estacion_estacion ON linea_estacion(estacion_id);

-- ============================================================
-- ACCESO
-- Puntos de entrada/salida de cada estación
-- ============================================================
CREATE TABLE acceso (
    id          SERIAL PRIMARY KEY,
    nombre      VARCHAR(100) NOT NULL,
    descripcion TEXT,
    tipo        VARCHAR(10) NOT NULL DEFAULT 'MIXTO',
    estacion_id INTEGER NOT NULL REFERENCES estacion(id) ON DELETE CASCADE,
    creado_at   TIMESTAMP DEFAULT NOW(),
    CONSTRAINT chk_acceso_tipo CHECK (tipo IN ('ENTRADA', 'SALIDA', 'MIXTO'))
);

CREATE INDEX idx_acceso_estacion ON acceso(estacion_id);

-- ============================================================
-- PARQUEO
-- Estacionamientos asignados a estaciones (algunas tienen parqueo)
-- ============================================================
CREATE TABLE parqueo (
    id          SERIAL PRIMARY KEY,
    nombre      VARCHAR(100) NOT NULL,
    capacidad   INTEGER NOT NULL DEFAULT 10,
    estacion_id INTEGER NOT NULL REFERENCES estacion(id) ON DELETE CASCADE,
    creado_at   TIMESTAMP DEFAULT NOW(),
    CONSTRAINT chk_parqueo_capacidad CHECK (capacidad > 0)
);

CREATE INDEX idx_parqueo_estacion ON parqueo(estacion_id);

-- ============================================================
-- BUS
-- Unidades de transporte del sistema
-- ============================================================
CREATE TABLE bus (
    id                      SERIAL PRIMARY KEY,
    numero_placa            VARCHAR(20) NOT NULL,
    capacidad_max_pasajeros INTEGER NOT NULL DEFAULT 80,
    pasajeros_actuales      INTEGER NOT NULL DEFAULT 0,
    estado                  VARCHAR(15) NOT NULL DEFAULT 'ACTIVO',
    modelo                  VARCHAR(100),
    anio                    INTEGER,
    linea_id                INTEGER REFERENCES linea(id) ON DELETE SET NULL,   -- nullable (sin asignar)
    parqueo_id              INTEGER NOT NULL REFERENCES parqueo(id) ON DELETE RESTRICT,
    creado_at               TIMESTAMP DEFAULT NOW(),
    actualizado_at          TIMESTAMP DEFAULT NOW(),
    CONSTRAINT uq_bus_placa UNIQUE (numero_placa),
    CONSTRAINT chk_bus_estado CHECK (estado IN ('ACTIVO', 'INACTIVO', 'MANTENIMIENTO')),
    CONSTRAINT chk_bus_pasajeros CHECK (pasajeros_actuales >= 0),
    CONSTRAINT chk_bus_capacidad CHECK (capacidad_max_pasajeros > 0),
    CONSTRAINT chk_bus_pasajeros_max CHECK (pasajeros_actuales <= capacidad_max_pasajeros * 2)
);

CREATE INDEX idx_bus_linea ON bus(linea_id);
CREATE INDEX idx_bus_parqueo ON bus(parqueo_id);
CREATE INDEX idx_bus_estado ON bus(estado);

-- ============================================================
-- PILOTO
-- Conductores del Transmetro con sus datos
-- ============================================================
CREATE TABLE piloto (
    id              SERIAL PRIMARY KEY,
    nombres         VARCHAR(100) NOT NULL,
    apellidos       VARCHAR(100) NOT NULL,
    dpi             VARCHAR(20) NOT NULL,
    fecha_nacimiento DATE,
    telefono        VARCHAR(20),
    email           VARCHAR(150),
    estado          VARCHAR(10) NOT NULL DEFAULT 'ACTIVO',
    bus_id          INTEGER REFERENCES bus(id) ON DELETE SET NULL,
    creado_at       TIMESTAMP DEFAULT NOW(),
    CONSTRAINT uq_piloto_dpi UNIQUE (dpi),
    CONSTRAINT chk_piloto_estado CHECK (estado IN ('ACTIVO', 'INACTIVO', 'SUSPENDIDO'))
);

CREATE INDEX idx_piloto_bus ON piloto(bus_id);
CREATE INDEX idx_piloto_dpi ON piloto(dpi);

-- ============================================================
-- HISTORIAL_EDUCATIVO
-- Niveles educativos de cada piloto
-- ============================================================
CREATE TABLE historial_educativo (
    id              SERIAL PRIMARY KEY,
    piloto_id       INTEGER NOT NULL REFERENCES piloto(id) ON DELETE CASCADE,
    nivel           VARCHAR(20) NOT NULL,
    institucion     VARCHAR(200),
    titulo          VARCHAR(200),
    anio_graduacion INTEGER,
    creado_at       TIMESTAMP DEFAULT NOW(),
    CONSTRAINT chk_nivel CHECK (nivel IN ('PRIMARIA', 'BASICO', 'DIVERSIFICADO', 'UNIVERSITARIO', 'POSTGRADO'))
);

CREATE INDEX idx_historial_piloto ON historial_educativo(piloto_id);

-- ============================================================
-- DIRECCION_PILOTO
-- Datos de residencia y contacto de pilotos
-- ============================================================
CREATE TABLE direccion_piloto (
    id                  SERIAL PRIMARY KEY,
    piloto_id           INTEGER NOT NULL REFERENCES piloto(id) ON DELETE CASCADE,
    calle               VARCHAR(255),
    zona                INTEGER,
    municipio           VARCHAR(100),
    departamento        VARCHAR(100),
    telefono_residencia VARCHAR(20),
    creado_at           TIMESTAMP DEFAULT NOW(),
    CONSTRAINT uq_direccion_piloto UNIQUE (piloto_id)   -- un piloto, una dirección
);

-- ============================================================
-- GUARDIA_SEGURIDAD
-- Guardia asignado a cada acceso de estación
-- ============================================================
CREATE TABLE guardia_seguridad (
    id          SERIAL PRIMARY KEY,
    nombres     VARCHAR(100) NOT NULL,
    apellidos   VARCHAR(100) NOT NULL,
    dpi         VARCHAR(20) NOT NULL,
    turno       VARCHAR(10) NOT NULL DEFAULT 'DIURNO',
    acceso_id   INTEGER NOT NULL REFERENCES acceso(id) ON DELETE CASCADE,
    creado_at   TIMESTAMP DEFAULT NOW(),
    CONSTRAINT uq_guardia_dpi UNIQUE (dpi),
    CONSTRAINT chk_guardia_turno CHECK (turno IN ('DIURNO', 'NOCTURNO', 'COMPLETO'))
);

CREATE INDEX idx_guardia_acceso ON guardia_seguridad(acceso_id);

-- ============================================================
-- OPERADOR
-- Persona asignada a la PC de trabajo de cada estación
-- ============================================================
CREATE TABLE operador (
    id          SERIAL PRIMARY KEY,
    nombres     VARCHAR(100) NOT NULL,
    apellidos   VARCHAR(100) NOT NULL,
    dpi         VARCHAR(20) NOT NULL,
    telefono    VARCHAR(20),
    email       VARCHAR(150),
    turno       VARCHAR(10) NOT NULL DEFAULT 'DIURNO',
    estacion_id INTEGER NOT NULL REFERENCES estacion(id) ON DELETE RESTRICT,
    creado_at   TIMESTAMP DEFAULT NOW(),
    CONSTRAINT uq_operador_dpi UNIQUE (dpi),
    CONSTRAINT uq_operador_estacion UNIQUE (estacion_id),  -- una PC por estación
    CONSTRAINT chk_operador_turno CHECK (turno IN ('DIURNO', 'NOCTURNO', 'COMPLETO'))
);

-- ============================================================
-- PC_TRABAJO
-- Computadora asignada a cada estación para el operador
-- ============================================================
CREATE TABLE pc_trabajo (
    id               SERIAL PRIMARY KEY,
    codigo           VARCHAR(50) NOT NULL,
    ip_address       VARCHAR(45),
    sistema_operativo VARCHAR(100),
    estacion_id      INTEGER NOT NULL REFERENCES estacion(id) ON DELETE CASCADE,
    operador_id      INTEGER REFERENCES operador(id) ON DELETE SET NULL,
    creado_at        TIMESTAMP DEFAULT NOW(),
    CONSTRAINT uq_pc_codigo UNIQUE (codigo),
    CONSTRAINT uq_pc_estacion UNIQUE (estacion_id)  -- una PC por estación
);

-- ============================================================
-- ALERTA_CAPACIDAD
-- Alertas de sobrecapacidad y espera extendida
-- ============================================================
CREATE TABLE alerta_capacidad (
    id          SERIAL PRIMARY KEY,
    bus_id      INTEGER NOT NULL REFERENCES bus(id) ON DELETE CASCADE,
    estacion_id INTEGER REFERENCES estacion(id) ON DELETE SET NULL,
    tipo        VARCHAR(20) NOT NULL,
    mensaje     TEXT NOT NULL,
    activa      BOOLEAN DEFAULT TRUE,
    creada_at   TIMESTAMP DEFAULT NOW(),
    resuelta_at TIMESTAMP,
    CONSTRAINT chk_alerta_tipo CHECK (tipo IN ('SOBRECAPACIDAD', 'ESPERA_EXTENDIDA'))
);

CREATE INDEX idx_alerta_bus ON alerta_capacidad(bus_id);
CREATE INDEX idx_alerta_estacion ON alerta_capacidad(estacion_id);
CREATE INDEX idx_alerta_activa ON alerta_capacidad(activa);
CREATE INDEX idx_alerta_tipo ON alerta_capacidad(tipo);

-- ============================================================
-- VISTA: Resumen de líneas con totales
-- ============================================================
CREATE OR REPLACE VIEW v_resumen_lineas AS
SELECT
    l.id,
    l.numero,
    l.nombre,
    l.origen,
    l.destino,
    l.distancia_total_km,
    l.activa,
    COUNT(DISTINCT le.estacion_id) AS total_estaciones,
    COUNT(DISTINCT b.id) AS total_buses,
    m.nombre AS municipalidad_nombre
FROM linea l
LEFT JOIN linea_estacion le ON le.linea_id = l.id
LEFT JOIN bus b ON b.linea_id = l.id
LEFT JOIN municipalidad m ON m.id = l.municipalidad_id
GROUP BY l.id, l.numero, l.nombre, l.origen, l.destino, l.distancia_total_km, l.activa, m.nombre;

-- ============================================================
-- VISTA: Reporte de estaciones con guardias y operador
-- ============================================================
CREATE OR REPLACE VIEW v_reporte_estaciones AS
SELECT
    e.id,
    e.nombre,
    e.zona,
    e.capacidad_max_pasajeros,
    e.tiene_parqueo,
    m.nombre AS municipalidad_nombre,
    o.nombres || ' ' || o.apellidos AS operador_nombre,
    COUNT(DISTINCT gs.id) AS total_guardias,
    STRING_AGG(DISTINCT l.numero::TEXT, ', ' ORDER BY l.numero::TEXT) AS lineas_numeros
FROM estacion e
LEFT JOIN municipalidad m ON m.id = e.municipalidad_id
LEFT JOIN operador o ON o.estacion_id = e.id
LEFT JOIN acceso a ON a.estacion_id = e.id
LEFT JOIN guardia_seguridad gs ON gs.acceso_id = a.id
LEFT JOIN linea_estacion le ON le.estacion_id = e.id
LEFT JOIN linea l ON l.id = le.linea_id
GROUP BY e.id, e.nombre, e.zona, e.capacidad_max_pasajeros, e.tiene_parqueo, m.nombre, o.nombres, o.apellidos;

-- ============================================================
-- HORARIO_LINEA
-- RF-05: Horarios de servicio diferenciados por tipo de día
-- ============================================================
CREATE TYPE tipo_dia AS ENUM ('HABIL', 'SABADO', 'DOMINGO_FESTIVO');

CREATE TABLE horario_linea (
    id          SERIAL PRIMARY KEY,
    linea_id    INTEGER NOT NULL REFERENCES linea(id) ON DELETE CASCADE,
    tipo_dia    tipo_dia NOT NULL,
    hora_inicio VARCHAR(5) NOT NULL,   -- Formato HH:MM, ej: '05:00'
    hora_fin    VARCHAR(5) NOT NULL,   -- Formato HH:MM, ej: '22:00'
    creado_at   TIMESTAMP DEFAULT NOW(),
    CONSTRAINT uq_horario_linea_dia UNIQUE (linea_id, tipo_dia),
    CONSTRAINT chk_hora_inicio_format CHECK (hora_inicio ~ '^([0-1][0-9]|2[0-3]):[0-5][0-9]$'),
    CONSTRAINT chk_hora_fin_format CHECK (hora_fin ~ '^([0-1][0-9]|2[0-3]):[0-5][0-9]$')
);

CREATE INDEX idx_horario_linea ON horario_linea(linea_id);

-- ============================================================
-- RECORRIDO_BUS
-- RF-17: Trazabilidad de visitas de cada bus a cada estación
-- ============================================================
CREATE TABLE recorrido_bus (
    id                    SERIAL PRIMARY KEY,
    bus_id                INTEGER NOT NULL REFERENCES bus(id) ON DELETE CASCADE,
    estacion_id           INTEGER NOT NULL REFERENCES estacion(id) ON DELETE CASCADE,
    linea_id              INTEGER REFERENCES linea(id) ON DELETE SET NULL,
    orden_visita          INTEGER NOT NULL,
    fecha_visita          DATE NOT NULL DEFAULT CURRENT_DATE,
    hora_llegada          TIMESTAMP NOT NULL DEFAULT NOW(),
    pasajeros_registrados INTEGER NOT NULL DEFAULT 0,
    creado_at             TIMESTAMP DEFAULT NOW(),
    CONSTRAINT chk_recorrido_pasajeros CHECK (pasajeros_registrados >= 0),
    CONSTRAINT chk_recorrido_orden CHECK (orden_visita >= 1)
);

CREATE INDEX idx_recorrido_bus ON recorrido_bus(bus_id);
CREATE INDEX idx_recorrido_estacion ON recorrido_bus(estacion_id);
CREATE INDEX idx_recorrido_fecha ON recorrido_bus(fecha_visita);
CREATE INDEX idx_recorrido_linea ON recorrido_bus(linea_id);

-- ============================================================
-- LOG_AUDITORIA
-- RNF-07: Registro de operaciones críticas del sistema
-- ============================================================
CREATE TABLE log_auditoria (
    id             SERIAL PRIMARY KEY,
    usuario_id     INTEGER,
    usuario_nombre VARCHAR(100),
    accion         VARCHAR(50) NOT NULL,
    tabla_afectada VARCHAR(100) NOT NULL,
    registro_id    INTEGER,
    descripcion    TEXT,
    creado_at      TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_auditoria_usuario ON log_auditoria(usuario_id);
CREATE INDEX idx_auditoria_tabla ON log_auditoria(tabla_afectada);
CREATE INDEX idx_auditoria_fecha ON log_auditoria(creado_at);

-- Mensaje de confirmación
DO $$ BEGIN RAISE NOTICE 'Schema Transmetro Guatemala creado exitosamente.'; END $$;
