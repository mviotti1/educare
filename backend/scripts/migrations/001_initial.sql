SET QUOTED_IDENTIFIER ON;
SET ANSI_NULLS ON;
GO

-- ============================================================================
-- Educare v2.0 - Migracion 001: esquema completo (reejecutable)
-- Convencion: snake_case | constraints nombrados | catalogos con id explicito
-- ============================================================================

-- Crear la base si no existe, y posicionarse en ella.
IF DB_ID('educare') IS NULL CREATE DATABASE educare;
GO
USE educare;
GO

-- ============================================================================
-- LIMPIEZA: DROP en orden inverso de dependencias (las que tienen FK primero)
-- ============================================================================
DROP VIEW IF EXISTS v_deuda_alumno;
GO

-- Primero se sueltan TODAS las FK, en bloque. Asi el orden de los DROP TABLE de abajo deja de
-- importar y el script es reejecutable de verdad: aplicado sobre una base que ya tenia las 48
-- tablas fallaba con el error 3726 (tipo_clase se dropeaba antes que clase_recurrente, que la
-- referencia).
DECLARE @drop_fks NVARCHAR(MAX) = N'';
SELECT @drop_fks = @drop_fks + N'ALTER TABLE ' + QUOTENAME(SCHEMA_NAME(t.schema_id)) + N'.'
    + QUOTENAME(t.name) + N' DROP CONSTRAINT ' + QUOTENAME(fk.name) + N';' + CHAR(10)
FROM sys.foreign_keys fk
JOIN sys.tables t ON t.object_id = fk.parent_object_id;
EXEC sys.sp_executesql @drop_fks;
GO

DROP TABLE IF EXISTS forma_de_pago_art_reunion;
DROP TABLE IF EXISTS forma_de_pago;
DROP TABLE IF EXISTS liquidacion_por_clase;
DROP TABLE IF EXISTS auditoria;
DROP TABLE IF EXISTS profesor_materia;
DROP TABLE IF EXISTS clase_materia;
DROP TABLE IF EXISTS clase_material;
DROP TABLE IF EXISTS clase_recurrente_dia;
DROP TABLE IF EXISTS tutor;
DROP TABLE IF EXISTS correo;
DROP TABLE IF EXISTS telefono;
DROP TABLE IF EXISTS bloqueo;
DROP TABLE IF EXISTS bloque_disponibilidad;
DROP TABLE IF EXISTS feriados;
DROP TABLE IF EXISTS parametro;
DROP TABLE IF EXISTS tarifa_profesor;
DROP TABLE IF EXISTS tarifa_alumno;
DROP TABLE IF EXISTS detalle_pago_reunion;
DROP TABLE IF EXISTS detalle_pago_articulacion;
DROP TABLE IF EXISTS saldo;
DROP TABLE IF EXISTS comprobante_profesor;
DROP TABLE IF EXISTS materia;
DROP TABLE IF EXISTS liquidacion_por_reunion;
DROP TABLE IF EXISTS liquidacion_por_articulacion;
DROP TABLE IF EXISTS clase_alumno;
DROP TABLE IF EXISTS tema_materia;
DROP TABLE IF EXISTS reunion;
DROP TABLE IF EXISTS articulacion;
DROP TABLE IF EXISTS pago;
DROP TABLE IF EXISTS clase;
DROP TABLE IF EXISTS estado_alumno_clase;
DROP TABLE IF EXISTS usuario;
DROP TABLE IF EXISTS tipo_clase;
DROP TABLE IF EXISTS clase_recurrente;
DROP TABLE IF EXISTS estado_clase;
DROP TABLE IF EXISTS comprobante_alumno;
DROP TABLE IF EXISTS alumno;
DROP TABLE IF EXISTS profesor;
DROP TABLE IF EXISTS tipo_descuento;
DROP TABLE IF EXISTS colegio;
DROP TABLE IF EXISTS cud;
DROP TABLE IF EXISTS psicopedagogia;
DROP TABLE IF EXISTS fonoaudiologia;
DROP TABLE IF EXISTS psicologia;
DROP TABLE IF EXISTS terapia_ocupacional;
DROP TABLE IF EXISTS tipo_educacion;
DROP TABLE IF EXISTS modalidad;
DROP TABLE IF EXISTS material;
GO

-- ============================================================================
-- 1. CATALOGOS DE ID FIJO (los referencia el codigo, no pueden ser IDENTITY)
-- ============================================================================
CREATE TABLE tipo_educacion (
    id_tipo_educacion INT NOT NULL,
    descripcion VARCHAR(100) NOT NULL,
    CONSTRAINT pk_tipo_educacion PRIMARY KEY (id_tipo_educacion)
);
INSERT INTO tipo_educacion (id_tipo_educacion, descripcion) VALUES
    (1, 'primaria'),
    (2, 'secundaria'),
    (3, 'tutoria'),
    (4, 'universitario');

CREATE TABLE modalidad (
    id_modalidad INT NOT NULL,
    descripcion VARCHAR(100) NOT NULL,
    CONSTRAINT pk_modalidad PRIMARY KEY (id_modalidad),
    CONSTRAINT uq_modalidad_descripcion UNIQUE (descripcion)
);
INSERT INTO modalidad (id_modalidad, descripcion) VALUES
    (1, 'presencial'),
    (2, 'virtual');

-- Estado del EVENTO clase
CREATE TABLE estado_clase (
    id_estado_clase INT NOT NULL,
    descripcion VARCHAR(100) NOT NULL,
    CONSTRAINT pk_estado_clase PRIMARY KEY (id_estado_clase)
);
INSERT INTO estado_clase (id_estado_clase, descripcion) VALUES
    (1, 'programada'),
    (2, 'dictada'),
    (3, 'cancelada por el profesor');

-- Estado COMERCIAL de un alumno en una clase (RF-04). Sin el 6: "resuelta" es
-- saldo.minutos_restantes = 0, no un estado que alguien carga a mano.
CREATE TABLE estado_alumno_clase (
    id_estado_alumno_clase INT NOT NULL,
    descripcion VARCHAR(100) NOT NULL,
    CONSTRAINT pk_estado_alumno_clase PRIMARY KEY (id_estado_alumno_clase)
);
INSERT INTO estado_alumno_clase (id_estado_alumno_clase, descripcion) VALUES
    (1, 'confirmada'),
    (2, 'pendiente de pago'),
    (3, 'cancelada - 100% a favor'),
    (4, 'cancelada - 50% a favor'),
    (5, 'cancelada - no saldo a favor');

-- ============================================================================
-- 2. TABLAS INDEPENDIENTES
-- ============================================================================

-- Se carga desde la aplicacion (no es catalogo de id fijo).
CREATE TABLE tipo_descuento (
    id_tipo_descuento INT IDENTITY(1,1) NOT NULL,
    descripcion VARCHAR(150) NOT NULL,
    valor DECIMAL(10,2) NOT NULL,
    vigente_desde DATE NOT NULL,
    vigente_hasta DATE NULL,
    CONSTRAINT pk_tipo_descuento PRIMARY KEY (id_tipo_descuento),
    CONSTRAINT ck_tipo_descuento_valor CHECK (valor > 0),
    CONSTRAINT ck_tipo_descuento_vigencia CHECK (vigente_hasta IS NULL OR vigente_hasta > vigente_desde)
);

CREATE TABLE tema_materia (
    id_tema_materia INT IDENTITY(1,1) NOT NULL,
    descripcion VARCHAR(255) NOT NULL,
    CONSTRAINT pk_tema_materia PRIMARY KEY (id_tema_materia),
    CONSTRAINT uq_tema_materia_descripcion UNIQUE (descripcion)
);

CREATE TABLE feriados (
    fecha_feriado DATE NOT NULL,
    descripcion VARCHAR(150) NULL,
    CONSTRAINT pk_feriados PRIMARY KEY (fecha_feriado)
);

CREATE TABLE material (
    id_material INT IDENTITY(1,1) NOT NULL,
    link VARCHAR(500) NOT NULL,
    CONSTRAINT pk_material PRIMARY KEY (id_material)
);

CREATE TABLE colegio (
    id_colegio INT IDENTITY(1,1) NOT NULL,
    nombre VARCHAR(150) NOT NULL,
    ubicacion VARCHAR(255) NULL,
    telefono VARCHAR(50) NULL,
    correo VARCHAR(150) NULL,
    activo BIT NOT NULL CONSTRAINT df_colegio_activo DEFAULT 1,
    CONSTRAINT pk_colegio PRIMARY KEY (id_colegio)
);

CREATE TABLE cud (
    id_cud INT IDENTITY(1,1) NOT NULL,
    descripcion VARCHAR(255) NOT NULL,
    CONSTRAINT pk_cud PRIMARY KEY (id_cud)
);

CREATE TABLE psicopedagogia (
    id_psicopedagogia INT IDENTITY(1,1) NOT NULL,
    nombre VARCHAR(150) NULL,
    telefono VARCHAR(50) NULL,
    CONSTRAINT pk_psicopedagogia PRIMARY KEY (id_psicopedagogia)
);

CREATE TABLE fonoaudiologia (
    id_fonoaudiologia INT IDENTITY(1,1) NOT NULL,
    nombre VARCHAR(150) NULL,
    telefono VARCHAR(50) NULL,
    CONSTRAINT pk_fonoaudiologia PRIMARY KEY (id_fonoaudiologia)
);

CREATE TABLE psicologia (
    id_psicologia INT IDENTITY(1,1) NOT NULL,
    nombre VARCHAR(150) NULL,
    telefono VARCHAR(50) NULL,
    CONSTRAINT pk_psicologia PRIMARY KEY (id_psicologia)
);

CREATE TABLE terapia_ocupacional (
    id_terapia_ocupacional INT IDENTITY(1,1) NOT NULL,
    nombre VARCHAR(150) NULL,
    telefono VARCHAR(50) NULL,
    CONSTRAINT pk_terapia_ocupacional PRIMARY KEY (id_terapia_ocupacional)
);

CREATE TABLE profesor (
    id_profesor INT IDENTITY(1,1) NOT NULL,
    nombre VARCHAR(100) NOT NULL,
    apellido VARCHAR(100) NOT NULL,
    telefono VARCHAR(50) NOT NULL,
    correo VARCHAR(150) NOT NULL,
    color_evento VARCHAR(30) NOT NULL,
    google_calendar_id VARCHAR(255) NULL,
    activo BIT NOT NULL CONSTRAINT df_profesor_activo DEFAULT 1,
    CONSTRAINT pk_profesor PRIMARY KEY (id_profesor)
);

CREATE TABLE usuario (
    id_usuario INT IDENTITY(1,1) NOT NULL,
    username VARCHAR(100) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    rol VARCHAR(50) NOT NULL,
    activo BIT NOT NULL CONSTRAINT df_usuario_activo DEFAULT 1,
    ultimo_login DATETIME2 NULL,
    CONSTRAINT pk_usuario PRIMARY KEY (id_usuario),
    CONSTRAINT uq_usuario_username UNIQUE (username),
    CONSTRAINT ck_usuario_rol CHECK (rol IN ('administrativo','coordinador','tester'))
);

-- RF-07: capacidad de aulas y topes, editables sin deploy
CREATE TABLE parametro (
    clave VARCHAR(100) NOT NULL,
    valor VARCHAR(255) NOT NULL,
    tipo VARCHAR(20) NOT NULL,
    CONSTRAINT pk_parametro PRIMARY KEY (clave),
    CONSTRAINT ck_parametro_tipo CHECK (tipo IN ('int','decimal','bool','string','time'))
);
INSERT INTO parametro (clave, valor, tipo) VALUES
    ('capacidad_aulas_presenciales', '4', 'int'),
    ('max_alumnos_clase_compartida', '4', 'int'),
    ('max_materias_por_clase',       '5', 'int');

-- ============================================================================
-- 3. COMPROBANTES
-- ============================================================================
CREATE TABLE comprobante_alumno (
    id_comprobante_alumno INT IDENTITY(1,1) NOT NULL,
    fecha DATE NOT NULL,
    monto DECIMAL(10,2) NOT NULL,
    tipo_archivo VARCHAR(50) NOT NULL,
    comprobante VARCHAR(500) NOT NULL,
    CONSTRAINT pk_comprobante_alumno PRIMARY KEY (id_comprobante_alumno)
);

CREATE TABLE comprobante_profesor (
    id_comprobante_profesor INT IDENTITY(1,1) NOT NULL,
    fecha DATE NOT NULL,
    monto DECIMAL(10,2) NOT NULL,
    tipo_archivo VARCHAR(50) NOT NULL,
    comprobante VARCHAR(500) NOT NULL,
    CONSTRAINT pk_comprobante_profesor PRIMARY KEY (id_comprobante_profesor)
);

-- ============================================================================
-- 4. TARIFAS (con vigencia: una clase vieja vale lo que valia)
-- ============================================================================
CREATE TABLE tarifa_profesor (
    id_tarifa_profesor INT IDENTITY(1,1) NOT NULL,
    id_tipo_educacion INT NOT NULL,
    id_modalidad INT NOT NULL,
    precio_hora DECIMAL(10,2) NOT NULL,
    vigente_desde DATE NOT NULL,
    vigente_hasta DATE NULL,
    CONSTRAINT pk_tarifa_profesor PRIMARY KEY (id_tarifa_profesor),
    CONSTRAINT fk_tarifa_prof_tipo_educacion FOREIGN KEY (id_tipo_educacion) REFERENCES tipo_educacion(id_tipo_educacion),
    CONSTRAINT fk_tarifa_prof_modalidad FOREIGN KEY (id_modalidad) REFERENCES modalidad(id_modalidad),
    CONSTRAINT ck_tarifa_prof_precio CHECK (precio_hora > 0),
    CONSTRAINT ck_tarifa_prof_vigencia CHECK (vigente_hasta IS NULL OR vigente_hasta > vigente_desde)
);
CREATE UNIQUE INDEX ux_tarifa_prof_vigente
    ON tarifa_profesor (id_tipo_educacion, id_modalidad) WHERE vigente_hasta IS NULL;

INSERT INTO tarifa_profesor (id_tipo_educacion, id_modalidad, precio_hora, vigente_desde) VALUES
    (1, 1, 11500.00, '2026-12-01'),   -- primaria presencial
    (2, 1, 13000.00, '2026-12-01'),   -- secundaria presencial
    (3, 1, 14000.00, '2026-12-01'),   -- tutoria presencial
    (4, 1, 15200.00, '2026-12-01'),   -- universitario presencial
    (1, 2,  9400.00, '2026-12-01'),   -- primaria virtual
    (2, 2, 10500.00, '2026-12-01'),   -- secundaria virtual
    (3, 2, 11500.00, '2026-12-01'),   -- tutoria virtual
    (4, 2, 12500.00, '2026-12-01');   -- universitario virtual

CREATE TABLE tarifa_alumno (
    id_tarifa_alumno INT IDENTITY(1,1) NOT NULL,
    id_tipo_educacion INT NOT NULL,
    id_modalidad INT NOT NULL,
    forma_pago VARCHAR(50) NOT NULL,
    precio_hora DECIMAL(10,2) NOT NULL,
    vigente_desde DATE NOT NULL,
    vigente_hasta DATE NULL,
    CONSTRAINT pk_tarifa_alumno PRIMARY KEY (id_tarifa_alumno),
    CONSTRAINT fk_tarifa_alu_tipo_educacion FOREIGN KEY (id_tipo_educacion) REFERENCES tipo_educacion(id_tipo_educacion),
    CONSTRAINT fk_tarifa_alu_modalidad FOREIGN KEY (id_modalidad) REFERENCES modalidad(id_modalidad),
    CONSTRAINT ck_tarifa_alu_forma CHECK (forma_pago IN ('efectivo','transferencia')),
    CONSTRAINT ck_tarifa_alu_precio CHECK (precio_hora > 0),
    CONSTRAINT ck_tarifa_alu_vigencia CHECK (vigente_hasta IS NULL OR vigente_hasta > vigente_desde)
);
CREATE UNIQUE INDEX ux_tarifa_alu_vigente
    ON tarifa_alumno (id_tipo_educacion, id_modalidad, forma_pago) WHERE vigente_hasta IS NULL;

INSERT INTO tarifa_alumno (id_tipo_educacion, id_modalidad, forma_pago, precio_hora, vigente_desde) VALUES
    (1, 1, 'transferencia', 23500.00, '2026-12-01'),
    (2, 1, 'transferencia', 25000.00, '2026-12-01'),
    (3, 1, 'transferencia', 26500.00, '2026-12-01'),
    (4, 1, 'transferencia', 28000.00, '2026-12-01'),
    (1, 1, 'efectivo',      23000.00, '2026-12-01'),
    (2, 1, 'efectivo',      24000.00, '2026-12-01'),
    (3, 1, 'efectivo',      26000.00, '2026-12-01'),
    (4, 1, 'efectivo',      27000.00, '2026-12-01'),
    (1, 2, 'transferencia', 20500.00, '2026-12-01'),
    (2, 2, 'transferencia', 22000.00, '2026-12-01'),
    (3, 2, 'transferencia', 23000.00, '2026-12-01'),
    (4, 2, 'transferencia', 25000.00, '2026-12-01'),
    (1, 2, 'efectivo',      20000.00, '2026-12-01'),
    (2, 2, 'efectivo',      21000.00, '2026-12-01'),
    (3, 2, 'efectivo',      22000.00, '2026-12-01'),
    (4, 2, 'efectivo',      23000.00, '2026-12-01');

-- Resolucion de tarifa vigente a una fecha:
--   WHERE vigente_desde <= @fecha AND (vigente_hasta IS NULL OR vigente_hasta > @fecha)
-- Subir un precio = cerrar la fila abierta (poner vigente_hasta) e insertar una nueva.
-- Nunca UPDATE del precio.

-- ============================================================================
-- 5. NIVEL 1
-- ============================================================================
-- RF-42: la materia ES tema x tipo_educacion x curso. Tutoria y universitario sin curso.
-- v5: curso pasa a nullable para que el CHECK de tipo_educacion 3,4 compile.
CREATE TABLE materia (
    id_materia INT IDENTITY(1,1) NOT NULL,
    id_tema_materia INT NOT NULL,
    id_tipo_educacion INT NOT NULL,
    curso TINYINT NULL,
    activo BIT NOT NULL CONSTRAINT df_materia_activo DEFAULT 1,
    CONSTRAINT pk_materia PRIMARY KEY (id_materia),
    CONSTRAINT fk_materia_tema FOREIGN KEY (id_tema_materia) REFERENCES tema_materia(id_tema_materia),
    CONSTRAINT fk_materia_tipo_educacion FOREIGN KEY (id_tipo_educacion) REFERENCES tipo_educacion(id_tipo_educacion),
    CONSTRAINT uq_materia_terna UNIQUE (id_tema_materia, id_tipo_educacion, curso),
    CONSTRAINT ck_materia_curso CHECK (
        (id_tipo_educacion IN (1,2) AND curso BETWEEN 1 AND 6)
     OR (id_tipo_educacion IN (3,4) AND curso IS NULL))
);

CREATE TABLE tipo_clase (
    id_tipo_clase INT IDENTITY(1,1) NOT NULL,
    id_tipo_educacion INT NOT NULL,
    id_modalidad INT NOT NULL,
    CONSTRAINT pk_tipo_clase PRIMARY KEY (id_tipo_clase),
    CONSTRAINT fk_tipo_clase_tipo_educacion FOREIGN KEY (id_tipo_educacion) REFERENCES tipo_educacion(id_tipo_educacion),
    CONSTRAINT fk_tipo_clase_modalidad FOREIGN KEY (id_modalidad) REFERENCES modalidad(id_modalidad),
    CONSTRAINT uq_tipo_clase_nivel_modalidad UNIQUE (id_tipo_educacion, id_modalidad)
);

CREATE TABLE bloque_disponibilidad (
    id_bloque INT IDENTITY(1,1) NOT NULL,
    id_profesor INT NOT NULL,
    dia_semana TINYINT NOT NULL,
    hora_inicio TIME NOT NULL,
    hora_fin TIME NOT NULL,
    id_modalidad INT NOT NULL,
    CONSTRAINT pk_bloque_disponibilidad PRIMARY KEY (id_bloque),
    CONSTRAINT fk_bloque_disp_profesor FOREIGN KEY (id_profesor) REFERENCES profesor(id_profesor),
    CONSTRAINT fk_bloque_disp_modalidad FOREIGN KEY (id_modalidad) REFERENCES modalidad(id_modalidad),
    CONSTRAINT ck_bloque_disp_dia CHECK (dia_semana BETWEEN 1 AND 7),
    CONSTRAINT ck_bloque_disp_horas CHECK (hora_fin > hora_inicio)
);

CREATE TABLE bloqueo (
    id_bloqueo INT IDENTITY(1,1) NOT NULL,
    id_profesor INT NOT NULL,
    fecha_desde DATETIME2 NOT NULL,
    fecha_hasta DATETIME2 NOT NULL,
    motivo VARCHAR(255) NULL,
    CONSTRAINT pk_bloqueo PRIMARY KEY (id_bloqueo),
    CONSTRAINT fk_bloqueo_profesor FOREIGN KEY (id_profesor) REFERENCES profesor(id_profesor),
    CONSTRAINT ck_bloqueo_rango CHECK (fecha_hasta > fecha_desde)
);

CREATE TABLE auditoria (
    id_log_auditoria BIGINT IDENTITY(1,1) NOT NULL,
    id_usuario INT NOT NULL,
    operacion CHAR(1) NOT NULL,
    nombre_tabla VARCHAR(100) NOT NULL,
    fila_anterior NVARCHAR(MAX) NULL,
    fila_nueva NVARCHAR(MAX) NOT NULL,
    fecha DATETIME2 NOT NULL CONSTRAINT df_auditoria_fecha DEFAULT SYSDATETIME(),
    CONSTRAINT pk_auditoria PRIMARY KEY (id_log_auditoria),
    CONSTRAINT fk_auditoria_usuario FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario),
    CONSTRAINT ck_auditoria_operacion CHECK (operacion IN ('I','U','D'))
);

-- v5: curso pasa a nullable (mismo motivo que materia).
CREATE TABLE alumno (
    id_alumno INT IDENTITY(1,1) NOT NULL,
    id_colegio INT NOT NULL,
    id_cud INT NULL,
    id_psicopedagogia INT NULL,
    id_fonoaudiologia INT NULL,
    id_psicologia INT NULL,
    id_terapia_ocupacional INT NULL,
    id_tipo_educacion INT NOT NULL,
    curso TINYINT NULL,
    nombre VARCHAR(100) NOT NULL,
    apellido VARCHAR(100) NOT NULL,
    activo BIT NOT NULL CONSTRAINT df_alumno_activo DEFAULT 1,
    CONSTRAINT pk_alumno PRIMARY KEY (id_alumno),
    CONSTRAINT fk_alumno_colegio FOREIGN KEY (id_colegio) REFERENCES colegio(id_colegio),
    CONSTRAINT fk_alumno_tipo_educacion FOREIGN KEY (id_tipo_educacion) REFERENCES tipo_educacion(id_tipo_educacion),
    CONSTRAINT fk_alumno_cud FOREIGN KEY (id_cud) REFERENCES cud(id_cud),
    CONSTRAINT fk_alumno_psicopedagogia FOREIGN KEY (id_psicopedagogia) REFERENCES psicopedagogia(id_psicopedagogia),
    CONSTRAINT fk_alumno_fonoaudiologia FOREIGN KEY (id_fonoaudiologia) REFERENCES fonoaudiologia(id_fonoaudiologia),
    CONSTRAINT fk_alumno_psicologia FOREIGN KEY (id_psicologia) REFERENCES psicologia(id_psicologia),
    CONSTRAINT fk_alumno_terapia_ocupacional FOREIGN KEY (id_terapia_ocupacional) REFERENCES terapia_ocupacional(id_terapia_ocupacional),
    CONSTRAINT ck_alumno_curso CHECK (
        (id_tipo_educacion IN (1,2) AND curso BETWEEN 1 AND 6)
     OR (id_tipo_educacion IN (3,4) AND curso IS NULL))
);

-- ============================================================================
-- 6. NIVEL 2
-- ============================================================================
CREATE TABLE telefono (
    id_telefono_alumno INT IDENTITY(1,1) NOT NULL,
    id_alumno INT NOT NULL,
    telefono VARCHAR(50) NOT NULL,
    asignado_recordatorio_pago BIT NOT NULL CONSTRAINT df_telefono_rec_pago DEFAULT 0,
    asignado_recordatorio_clase BIT NOT NULL CONSTRAINT df_telefono_rec_clase DEFAULT 0,
    CONSTRAINT pk_telefono PRIMARY KEY (id_telefono_alumno),
    CONSTRAINT fk_telefono_alumno FOREIGN KEY (id_alumno) REFERENCES alumno(id_alumno)
);

CREATE TABLE correo (
    id_correo_alumno INT IDENTITY(1,1) NOT NULL,
    id_alumno INT NOT NULL,
    correo VARCHAR(150) NOT NULL,
    asignado_invitado_google_calendar BIT NOT NULL CONSTRAINT df_correo_inv_gcal DEFAULT 0,
    CONSTRAINT pk_correo PRIMARY KEY (id_correo_alumno),
    CONSTRAINT fk_correo_alumno FOREIGN KEY (id_alumno) REFERENCES alumno(id_alumno)
);

CREATE TABLE tutor (
    id_tutor INT IDENTITY(1,1) NOT NULL,
    id_alumno INT NOT NULL,
    rol VARCHAR(50) NOT NULL,
    nombre VARCHAR(100) NOT NULL,
    apellido VARCHAR(100) NOT NULL,
    telefono VARCHAR(50) NOT NULL,
    CONSTRAINT pk_tutor PRIMARY KEY (id_tutor),
    CONSTRAINT fk_tutor_alumno FOREIGN KEY (id_alumno) REFERENCES alumno(id_alumno),
    CONSTRAINT ck_rol_valido CHECK (rol IN ('madre', 'padre', 'tutor'))
);

-- RF-11: template, no regenera. Maximo 12 meses.
-- v5: el CHECK con DATEADD no es determinista en SQL Server. Validar en el service
-- o con un trigger que rechace fecha_hasta > DATEADD(MONTH, 12, fecha_desde).
CREATE TABLE clase_recurrente (
    id_clase_recurrente INT IDENTITY(1,1) NOT NULL,
    id_profesor INT NOT NULL,
    id_alumno INT NOT NULL,
    id_tipo_clase INT NOT NULL,
    fecha_desde DATE NOT NULL,
    fecha_hasta DATE NOT NULL,
    google_calendar_master_id VARCHAR(255) NULL,
    CONSTRAINT pk_clase_recurrente PRIMARY KEY (id_clase_recurrente),
    CONSTRAINT fk_clase_rec_profesor FOREIGN KEY (id_profesor) REFERENCES profesor(id_profesor),
    CONSTRAINT fk_clase_rec_alumno FOREIGN KEY (id_alumno) REFERENCES alumno(id_alumno),
    CONSTRAINT fk_clase_rec_tipo_clase FOREIGN KEY (id_tipo_clase) REFERENCES tipo_clase(id_tipo_clase),
    CONSTRAINT ck_clase_rec_rango CHECK (fecha_hasta > fecha_desde)
);

-- v5: duracion acepta 150 (2.5h) y 180 (3h).
CREATE TABLE clase_recurrente_dia (
    id_clase_recurrente INT NOT NULL,
    dia_semana TINYINT NOT NULL,
    hora_inicio TIME NOT NULL,
    duracion INT NOT NULL,
    CONSTRAINT pk_clase_recurrente_dia PRIMARY KEY (id_clase_recurrente, dia_semana, hora_inicio),
    CONSTRAINT fk_clase_rec_dia_clase_rec FOREIGN KEY (id_clase_recurrente) REFERENCES clase_recurrente(id_clase_recurrente),
    CONSTRAINT ck_clase_rec_dia_dia CHECK (dia_semana BETWEEN 1 AND 7),
    CONSTRAINT ck_clase_rec_dia_duracion CHECK (duracion IN (30,60,90,120,150,180))
);

CREATE TABLE reunion (
    id_reunion INT IDENTITY(1,1) NOT NULL,
    id_alumno INT NOT NULL,
    id_usuario INT NOT NULL,
    fecha_exacta DATE NOT NULL,
    hora_inicio TIME NOT NULL,
    duracion INT NOT NULL,
    titulo VARCHAR(200) NOT NULL,
    descripcion VARCHAR(500) NULL,
    color_evento VARCHAR(30) NOT NULL,
    google_calendar_event_id VARCHAR(255) NULL,
    CONSTRAINT pk_reunion PRIMARY KEY (id_reunion),
    CONSTRAINT fk_reunion_alumno FOREIGN KEY (id_alumno) REFERENCES alumno(id_alumno),
    CONSTRAINT fk_reunion_usuario FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario),
    CONSTRAINT ck_reunion_duracion CHECK (duracion > 0)
);

CREATE TABLE articulacion (
    id_articulacion INT IDENTITY(1,1) NOT NULL,
    id_alumno INT NOT NULL,
    id_usuario INT NOT NULL,
    fecha_exacta DATE NOT NULL,
    minutos INT NOT NULL,
    descripcion VARCHAR(500) NULL,
    CONSTRAINT pk_articulacion PRIMARY KEY (id_articulacion),
    CONSTRAINT fk_articulacion_alumno FOREIGN KEY (id_alumno) REFERENCES alumno(id_alumno),
    CONSTRAINT fk_articulacion_usuario FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario),
    CONSTRAINT ck_articulacion_minutos CHECK (minutos > 0)
);

-- ============================================================================
-- 7. CLASE
-- ============================================================================
-- v5: duracion acepta 150 (2.5h) y 180 (3h).
CREATE TABLE clase (
    id_clase INT IDENTITY(1,1) NOT NULL,
    id_tipo_clase INT NOT NULL,
    id_clase_recurrente INT NULL,
    id_profesor INT NOT NULL,
    id_estado_clase INT NOT NULL,
    google_calendar_instance_id VARCHAR(255) NULL,
    link_clase VARCHAR(500) NULL,
    fecha_exacta DATE NOT NULL,
    hora_inicio TIME NOT NULL,
    duracion INT NOT NULL,
    descripcion VARCHAR(500) NULL,
    CONSTRAINT pk_clase PRIMARY KEY NONCLUSTERED (id_clase),
    CONSTRAINT fk_clase_tipo_clase FOREIGN KEY (id_tipo_clase) REFERENCES tipo_clase(id_tipo_clase),
    CONSTRAINT fk_clase_recurrente FOREIGN KEY (id_clase_recurrente) REFERENCES clase_recurrente(id_clase_recurrente),
    CONSTRAINT fk_clase_profesor FOREIGN KEY (id_profesor) REFERENCES profesor(id_profesor),
    CONSTRAINT fk_clase_estado FOREIGN KEY (id_estado_clase) REFERENCES estado_clase(id_estado_clase),
    CONSTRAINT ck_clase_duracion CHECK (duracion IN (30,60,90,120,150,180))
);
CREATE CLUSTERED INDEX ix_clase_clustered ON clase (fecha_exacta, id_clase);

CREATE TABLE profesor_materia (
    id_profesor INT NOT NULL,
    id_materia INT NOT NULL,
    CONSTRAINT pk_profesor_materia PRIMARY KEY (id_profesor, id_materia),
    CONSTRAINT fk_prof_mat_profesor FOREIGN KEY (id_profesor) REFERENCES profesor(id_profesor),
    CONSTRAINT fk_prof_mat_materia FOREIGN KEY (id_materia) REFERENCES materia(id_materia)
);

CREATE TABLE clase_materia (
    id_clase INT NOT NULL,
    id_materia INT NOT NULL,
    CONSTRAINT pk_clase_materia PRIMARY KEY (id_clase, id_materia),
    CONSTRAINT fk_clase_mat_clase FOREIGN KEY (id_clase) REFERENCES clase(id_clase),
    CONSTRAINT fk_clase_mat_materia FOREIGN KEY (id_materia) REFERENCES materia(id_materia)
);

CREATE TABLE clase_material (
    id_clase INT NOT NULL,
    id_material INT NOT NULL,
    CONSTRAINT pk_clase_material PRIMARY KEY (id_clase, id_material),
    CONSTRAINT fk_clase_material_clase FOREIGN KEY (id_clase) REFERENCES clase(id_clase),
    CONSTRAINT fk_clase_material_material FOREIGN KEY (id_material) REFERENCES material(id_material)
);

-- ============================================================================
-- 8. SALDO A FAVOR, EN MINUTOS, POR (CLASE ORIGEN, ALUMNO)
-- ============================================================================
-- Solo se genera por una clase cancelada con estado 3 (100% a favor) o 4 (50%).
-- id_clase_origen NOT NULL: no existe saldo por excedente de pago.
-- Sin CHECK de duraciones: el 50% de 90 es 45, el 50% de 150 es 75.
CREATE TABLE saldo (
    id_saldo INT IDENTITY(1,1) NOT NULL,
    id_clase_origen INT NOT NULL,
    id_alumno INT NOT NULL,
    minutos_totales INT NOT NULL,
    minutos_restantes INT NOT NULL,
    valor_hora_origen DECIMAL(10,2) NOT NULL,
    fecha_generacion DATE NOT NULL CONSTRAINT df_saldo_fecha DEFAULT CAST(SYSDATETIME() AS DATE),
    CONSTRAINT pk_saldo PRIMARY KEY (id_saldo),
    CONSTRAINT uq_saldo_clase_alumno UNIQUE (id_clase_origen, id_alumno),
    CONSTRAINT ck_saldo_totales CHECK (minutos_totales > 0),
    CONSTRAINT ck_saldo_restantes CHECK (minutos_restantes BETWEEN 0 AND minutos_totales)
);
-- FK a clase_alumno se crea mas adelante (clase_alumno todavia no existe).

-- ============================================================================
-- 9. PAGOS
-- ============================================================================
-- monto_total = lo que efectivamente entro a caja, ya descontado.
-- descuento_aplicado = pesos descontados (no porcentaje).
--
-- INVARIANTES (verificables en chequeo nocturno, no como CHECK):
--   1) SUM(forma_de_pago.monto) del pago = pago.monto_total
--   2) SUM(clase_alumno.importe_cobrado) del pago = pago.monto_total
--
-- ANULACION: no se borra un pago, se anula. Al anular (en el service):
--   1) Setear fecha_anulacion, motivo_anulacion, id_usuario_anulacion.
--   2) Las clase_alumno que apuntaban a este pago vuelven a id_pago = NULL,
--      importe_cobrado = NULL, y estado = pendiente de pago (2).
--   3) Los minutos consumidos de cada saldo referenciado en forma_de_pago
--      se devuelven (sumar de vuelta minutos_restantes).
CREATE TABLE pago (
    id_pago INT IDENTITY(1,1) NOT NULL,
    id_alumno INT NOT NULL,
    id_usuario INT NOT NULL,
    id_tipo_descuento INT NULL,
    descuento_aplicado DECIMAL(10,2) NOT NULL CONSTRAINT df_pago_descuento DEFAULT 0,
    fecha_pago DATE NOT NULL,
    monto_total DECIMAL(10,2) NOT NULL,
    fecha_anulacion DATETIME2 NULL,
    motivo_anulacion VARCHAR(255) NULL,
    id_usuario_anulacion INT NULL,
    CONSTRAINT pk_pago PRIMARY KEY (id_pago),
    CONSTRAINT uq_pago_alumno UNIQUE (id_pago, id_alumno),
    CONSTRAINT fk_pago_alumno FOREIGN KEY (id_alumno) REFERENCES alumno(id_alumno),
    CONSTRAINT fk_pago_usuario FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario),
    CONSTRAINT fk_pago_tipo_descuento FOREIGN KEY (id_tipo_descuento) REFERENCES tipo_descuento(id_tipo_descuento),
    CONSTRAINT fk_pago_usuario_anulacion FOREIGN KEY (id_usuario_anulacion) REFERENCES usuario(id_usuario),
    CONSTRAINT ck_pago_descuento CHECK (descuento_aplicado >= 0),
    CONSTRAINT ck_pago_monto CHECK (monto_total >= 0),
    CONSTRAINT ck_pago_anulacion CHECK (
        (fecha_anulacion IS NULL AND motivo_anulacion IS NULL AND id_usuario_anulacion IS NULL)
     OR (fecha_anulacion IS NOT NULL AND motivo_anulacion IS NOT NULL AND id_usuario_anulacion IS NOT NULL))
);

-- Solo para pagos de clases. Las reuniones y articulaciones tienen su propia
-- tabla forma_de_pago_art_reunion.
-- v5: minutos nullable, solo tiene sentido para clase_pasada.
-- v5: id_comprobante_alumno se mueve de pago a aca (por linea).
CREATE TABLE forma_de_pago (
    id_forma_de_pago INT IDENTITY(1,1) NOT NULL,
    id_pago INT NOT NULL,
    id_saldo INT NULL,
    id_comprobante_alumno INT NULL,
    tipo_pago VARCHAR(50) NOT NULL,
    minutos_absorbidos INT NULL,
    monto_pagado DECIMAL(10,2) NOT NULL,
    CONSTRAINT pk_forma_de_pago PRIMARY KEY (id_forma_de_pago),
    CONSTRAINT fk_forma_pago_pago FOREIGN KEY (id_pago) REFERENCES pago(id_pago),
    CONSTRAINT fk_forma_pago_saldo FOREIGN KEY (id_saldo) REFERENCES saldo(id_saldo),
    CONSTRAINT fk_forma_pago_comprobante FOREIGN KEY (id_comprobante_alumno) REFERENCES comprobante_alumno(id_comprobante_alumno),
    CONSTRAINT ck_forma_pago_tipo CHECK (tipo_pago IN ('efectivo','transferencia','clase_pasada')),
    CONSTRAINT ck_forma_pago_monto CHECK (monto_pagado >= 0),
    CONSTRAINT ck_forma_pago_coherente CHECK (
        (tipo_pago = 'clase_pasada'
            AND id_saldo IS NOT NULL
            AND id_comprobante_alumno IS NULL
            AND minutos_absorbidos > 0
            AND monto_pagado = 0)
     OR (tipo_pago IN ('efectivo','transferencia')
            AND id_saldo IS NULL
            AND minutos_absorbidos IS NULL
            AND id_comprobante_alumno IS NOT NULL
            AND monto_pagado > 0))
);

-- ============================================================================
-- 9b. CLASE_ALUMNO (depende de clase y de pago)
-- ============================================================================
-- El estado comercial y la plata son POR ALUMNO (RF-16).
-- importe_cobrado  = lo efectivamente imputado de un pago, con descuento global repartido.
-- Relacion 1:1 pago-clase por el lado de la clase: un pago no se imputa a una
-- clase hasta que la cubre completa. id_pago IS NULL = clase impaga.
-- FK compuesto (id_pago, id_alumno) -> pago(id_pago, id_alumno): impide imputar
-- el pago de un alumno a la clase de otro.
CREATE TABLE clase_alumno (
    id_alumno INT NOT NULL,
    id_clase INT NOT NULL,
    id_estado_alumno_clase INT NOT NULL,
    id_pago INT NULL,
    importe_cobrado DECIMAL(10,2) NULL,
    CONSTRAINT pk_clase_alumno PRIMARY KEY (id_alumno, id_clase),
    CONSTRAINT fk_clase_alum_alumno FOREIGN KEY (id_alumno) REFERENCES alumno(id_alumno),
    CONSTRAINT fk_clase_alum_clase FOREIGN KEY (id_clase) REFERENCES clase(id_clase),
    CONSTRAINT fk_clase_alum_estado FOREIGN KEY (id_estado_alumno_clase)
        REFERENCES estado_alumno_clase(id_estado_alumno_clase),
    CONSTRAINT fk_clase_alum_pago FOREIGN KEY (id_pago, id_alumno)
        REFERENCES pago (id_pago, id_alumno),
    CONSTRAINT ck_clase_alumno_pago_coherente CHECK (
        (id_pago IS NULL AND importe_cobrado IS NULL)
     OR (id_pago IS NOT NULL AND importe_cobrado IS NOT NULL AND importe_cobrado >= 0))
);

-- FK de saldo a clase_alumno (se crea aca porque clase_alumno ya existe)
ALTER TABLE saldo ADD CONSTRAINT fk_saldo_clase_alumno
    FOREIGN KEY (id_alumno, id_clase_origen)
    REFERENCES clase_alumno (id_alumno, id_clase);

-- v5: indice no unico por id_clase (reemplaza el UNIQUE redundante de la v4).
-- La PK ya cubre (id_alumno, id_clase); este indice sirve para buscar
-- alumnos de una clase.
CREATE INDEX ix_clase_alumno_clase ON clase_alumno (id_clase)
    INCLUDE (id_alumno, id_estado_alumno_clase, id_pago, importe_cobrado);

-- ============================================================================
-- 10. LIQUIDACIONES
-- ============================================================================
-- Una por clase. El detalle del calculo se congela en la fila: duracion,
-- valor hora, alumnos computados y factor explican monto_profesor sin
-- depender de clase, que se puede editar despues.
-- Una vez puesta fecha_liquidacion_clase no se recalcula nada: las
-- correcciones van como ajuste del periodo siguiente.
-- v5: id_nivel -> id_tipo_educacion, FK a tipo_educacion.
-- v5: monto_profesor deja de ser columna calculada PERSISTED y se guarda.
-- v5: valor_hora_clase afuera, el precio al alumno se resuelve en el service.
-- monto_instituto = SUM(clase_alumno.importe_cobrado de esta clase) - monto_profesor.
-- Queda NULL hasta que todos los alumnos de la clase esten cobrados.
CREATE TABLE liquidacion_por_clase (
    id_liquidacion INT IDENTITY(1,1) NOT NULL,
    id_clase INT NOT NULL,
    id_comprobante_profesor INT NULL,
    id_tipo_educacion INT NOT NULL,
    id_modalidad INT NOT NULL,
    fecha_liquidacion_clase DATE NULL,
    duracion_minutos INT NOT NULL,
    valor_hora_profesor DECIMAL(10,2) NOT NULL,
    cantidad_alumnos_computados INT NOT NULL,
    factor_aplicado DECIMAL(4,2) NOT NULL,
    monto_profesor DECIMAL(10,2) NULL,
    monto_instituto DECIMAL(10,2) NULL,
    CONSTRAINT pk_liquidacion_por_clase PRIMARY KEY (id_liquidacion),
    CONSTRAINT uq_liquidacion_clase UNIQUE (id_clase),
    CONSTRAINT fk_liq_clase_clase FOREIGN KEY (id_clase)
        REFERENCES clase(id_clase),
    CONSTRAINT fk_liq_clase_comp_profesor FOREIGN KEY (id_comprobante_profesor)
        REFERENCES comprobante_profesor(id_comprobante_profesor),
    CONSTRAINT fk_liq_clase_tipo_educacion FOREIGN KEY (id_tipo_educacion)
        REFERENCES tipo_educacion(id_tipo_educacion),
    CONSTRAINT fk_liq_clase_modalidad FOREIGN KEY (id_modalidad)
        REFERENCES modalidad(id_modalidad),
    CONSTRAINT ck_liq_clase_duracion CHECK (duracion_minutos > 0),
    CONSTRAINT ck_liq_clase_valor_hora CHECK (valor_hora_profesor > 0),
    CONSTRAINT ck_liq_clase_alumnos CHECK (cantidad_alumnos_computados >= 0),
    CONSTRAINT ck_liq_clase_monto_profesor CHECK (monto_profesor IS NULL OR monto_profesor >= 0),
    -- Si esta liquidada tiene monto y comprobante.
    CONSTRAINT ck_liq_clase_liquidada CHECK (
        fecha_liquidacion_clase IS NULL
     OR (monto_profesor IS NOT NULL AND id_comprobante_profesor IS NOT NULL))
);

CREATE INDEX ix_liq_clase_pendiente
    ON liquidacion_por_clase (id_clase)
    INCLUDE (monto_profesor)
    WHERE fecha_liquidacion_clase IS NULL;

-- Las siguientes 4 tablas las copie con el minimo arreglo para que compilen.
-- mateo las va a analizar aparte.
CREATE TABLE liquidacion_por_reunion (
    id_liquidacion_reunion INT IDENTITY(1,1) NOT NULL,
    id_usuario INT NOT NULL,
    fecha_liquidacion_reunion DATE NOT NULL,
    monto_administrativa DECIMAL(10,2) NOT NULL,
    CONSTRAINT pk_liquidacion_por_reunion PRIMARY KEY (id_liquidacion_reunion),
    CONSTRAINT fk_liq_reunion_usuario FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario)
);

CREATE TABLE liquidacion_por_articulacion (
    id_liquidacion_articulacion INT IDENTITY(1,1) NOT NULL,
    id_usuario INT NOT NULL,
    fecha_liquidacion_articulacion DATE NOT NULL,
    monto_administrativa DECIMAL(10,2) NOT NULL,
    CONSTRAINT pk_liquidacion_por_articulacion PRIMARY KEY (id_liquidacion_articulacion),
    CONSTRAINT fk_liq_art_usuario FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario)
);

-- v5: id_forma_de_pago afuera. La forma de pago ahora apunta aca.
CREATE TABLE detalle_pago_reunion (
    id_detalle_pago_reunion INT IDENTITY(1,1) NOT NULL,
    id_reunion INT NOT NULL,
    id_liquidacion_reunion INT NULL,
    fecha_pago_reunion DATE NULL,
    CONSTRAINT pk_detalle_pago_reunion PRIMARY KEY (id_detalle_pago_reunion),
    CONSTRAINT uq_detalle_pago_reunion_id_reunion UNIQUE (id_reunion),
    CONSTRAINT fk_det_pago_reunion_reunion FOREIGN KEY (id_reunion)
        REFERENCES reunion(id_reunion),
    CONSTRAINT fk_det_pago_reunion_liquidacion FOREIGN KEY (id_liquidacion_reunion)
        REFERENCES liquidacion_por_reunion(id_liquidacion_reunion)
);

-- v5: id_forma_de_pago afuera, idem.
CREATE TABLE detalle_pago_articulacion (
    id_detalle_pago_articulacion INT IDENTITY(1,1) NOT NULL,
    id_articulacion INT NOT NULL,
    id_liquidacion_articulacion INT NULL,
    fecha_pago_articulacion DATE NULL,
    CONSTRAINT pk_detalle_pago_articulacion PRIMARY KEY (id_detalle_pago_articulacion),
    CONSTRAINT uq_detalle_pago_art_id_art UNIQUE (id_articulacion),
    CONSTRAINT fk_det_pago_art_articulacion FOREIGN KEY (id_articulacion)
        REFERENCES articulacion(id_articulacion),
    CONSTRAINT fk_det_pago_art_liquidacion FOREIGN KEY (id_liquidacion_articulacion)
        REFERENCES liquidacion_por_articulacion(id_liquidacion_articulacion)
);

-- ============================================================================
-- Forma de pago de reuniones y articulaciones.
-- Separada de forma_de_pago: no hay saldo a favor ni minutos en juego,
-- y el cobro no tiene cabecera de pago.
-- Una fila por medio de pago: una reunion se puede cobrar parte en
-- efectivo y parte en transferencia.
-- ============================================================================
CREATE TABLE forma_de_pago_art_reunion (
    id_forma_de_pago INT IDENTITY(1,1) NOT NULL,
    id_detalle_pago_reunion INT NULL,
    id_detalle_pago_articulacion INT NULL,
    id_comprobante_alumno INT NULL,
    tipo_pago VARCHAR(50) NOT NULL,
    monto DECIMAL(10,2) NOT NULL,
    CONSTRAINT pk_forma_de_pago_art_reunion PRIMARY KEY (id_forma_de_pago),
    CONSTRAINT fk_fp_art_reu_detalle_reunion FOREIGN KEY (id_detalle_pago_reunion)
        REFERENCES detalle_pago_reunion(id_detalle_pago_reunion),
    CONSTRAINT fk_fp_art_reu_detalle_articulacion FOREIGN KEY (id_detalle_pago_articulacion)
        REFERENCES detalle_pago_articulacion(id_detalle_pago_articulacion),
    CONSTRAINT fk_fp_art_reu_comprobante FOREIGN KEY (id_comprobante_alumno)
        REFERENCES comprobante_alumno(id_comprobante_alumno),
    CONSTRAINT ck_fp_art_reu_tipo CHECK (tipo_pago IN ('efectivo','transferencia')),
    CONSTRAINT ck_fp_art_reu_monto CHECK (monto > 0),
    -- Uno y solo uno de los dos origenes.
    CONSTRAINT ck_fp_art_reu_origen CHECK (
        (id_detalle_pago_reunion IS NOT NULL AND id_detalle_pago_articulacion IS NULL)
     OR (id_detalle_pago_reunion IS NULL AND id_detalle_pago_articulacion IS NOT NULL))
);

CREATE INDEX ix_fp_art_reu_reunion
    ON forma_de_pago_art_reunion (id_detalle_pago_reunion)
    WHERE id_detalle_pago_reunion IS NOT NULL;
CREATE INDEX ix_fp_art_reu_articulacion
    ON forma_de_pago_art_reunion (id_detalle_pago_articulacion)
    WHERE id_detalle_pago_articulacion IS NOT NULL;

-- ============================================================================
-- 11. INDICES
-- ============================================================================
-- RF-08: mismo profesor, misma fecha, misma hora de inicio.
-- El solapamiento real lo valida el service con sp_getapplock por profesor y fecha.
CREATE UNIQUE INDEX ux_clase_profesor_horario
    ON clase (id_profesor, fecha_exacta, hora_inicio)
    WHERE id_estado_clase IN (1, 2);

CREATE INDEX ix_clase_profesor     ON clase (id_profesor, fecha_exacta)
    INCLUDE (duracion, id_estado_clase, id_tipo_clase);
CREATE INDEX ix_clase_alumno_pago  ON clase_alumno (id_pago) WHERE id_pago IS NOT NULL;
CREATE INDEX ix_clase_alumno_deuda ON clase_alumno (id_alumno) INCLUDE (id_clase) WHERE id_pago IS NULL;
CREATE INDEX ix_pago_alumno_fecha  ON pago (id_alumno, fecha_pago);
CREATE INDEX ix_pago_fecha         ON pago (fecha_pago) WHERE fecha_anulacion IS NULL;
CREATE INDEX ix_bloqueo_profesor   ON bloqueo (id_profesor, fecha_desde);
CREATE INDEX ix_saldo_disponible   ON saldo (id_alumno) INCLUDE (minutos_restantes) WHERE minutos_restantes > 0;

-- ============================================================================
-- NOTAS DE USO
-- ============================================================================
-- CONSUMO DE SALDO (misma transaccion que inserta la forma_de_pago):
--
--   UPDATE saldo
--      SET minutos_restantes = minutos_restantes - @minutos
--    WHERE id_saldo = @id_saldo
--      AND minutos_restantes >= @minutos;
--
--   IF @@ROWCOUNT = 0
--       THROW 51001, 'Saldo insuficiente o consumido por otra sesion.', 1;
--
-- El WHERE condicional evita el doble gasto: si dos administrativas consumen
-- el mismo saldo a la vez, solo una gana la carrera. La otra recibe el THROW.
-- ck_saldo_restantes (CHECK >= 0) queda como red de seguridad.
--
-- LIQUIDACION AL PROFESOR (las reglas viven en el codigo):
--   n = alumnos de la clase en estado 1, 2 o 5 (clase ya pasada)
--   factor = n >= 1  ->  1 + 0.5 * (n - 1)
--            n  = 0 y hay algun alumno en estado 4  ->  0.5 (individual), 0 (compartida)
--            resto  ->  0
