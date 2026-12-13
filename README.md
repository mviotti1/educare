# Educare
Sistema de gestión de clases/turnos, disponibilidad de profesores, facturación y métricas para toma de desiciones.

El sistema es para un instituto de clases particulares. Cuenta con alrededor de 25 profesores y 300 alumnos, 4 administrativas gestionan la disponibilidad de los profesores, la reserva de los turnos, así como los cobros y pagos correspondientes.

En marzo se implementó un chatbot con n8n, no resolvió realmente el problema. El motivo fue que estuvo mal relevado, el problema no era el chat, sino la complejidad para gestionar el instituto debido a la cantidad de excels/sheets diferentes inconsistentes. El CRM no fue bien recibido por el equipo administrativo tampoco.
Con este sistema se busca revertir lo anterior y quedarse con lo positivo, recordatorios y notificaciones, automáticas, vía Whatsapp API (modo coexistencia).

Se plantea un cliente pesado porque el sistema se abre una vez y se lo utiliza a lo largo del día. Un backend con una arquitectura de 3 capas (controller, service, repository) y una API rest. Para la base de datos se optó por un motor relacional, ya que el sistema será utilizado por pocas personas y el negocio tiene reglas complejas que modelar. El modelado de datos requiere mucha atención por entidades del dominio como "Clases Recurrentes/Fijas", "Clases Compartidas" donde el pago es individual por alumno, pero uno por clase y profesor al fin y al cabo, también por la posibilidad de pagar con saldo a favor de clases pasadas, entre otras reglas de negocio.

El sistema debe contemplar muy bien la concurrencia, no sólo por la posibilidad de 4 administrativas trabajando a la vez, sino que también por un posible chatbot a integrar en un futuro.

Las tecnologías seleccionadas fueron:
- Frontend:
  - React
- Backend:
  - Javascript
  - Node.js
  - Express
- Base de Datos:
  - SQL Server

 El git flow:
 Github Actions:

---

# Modelo de Eventos - Requerimientos Funcionales

## 1. Clases

**RF-01** Poder agendar/modificar/cancelar una clase. De clases pasadas solo se puede modificar el estado. Las duraciones posibles son 30, 60, 90, 120, 150 y 180 minutos.

**RF-02** Panel que propone horarios de acuerdo a la o las características de la clase fijadas.

**RF-03** Es muy común que un profesor cancele. Facilitar la búsqueda de reemplazos: un botón o panel dentro del buscador de clases que diga buscar reemplazo.

**RF-04** Estado del ciclo de vida de la clase: Confirmada (1), Pendiente de pago (2), Cancelada - 100% a favor (3), Cancelada - 50% a favor (4), Cancelada - No saldo a favor (5), Cancelada - Resuelta (6). «Activa» = estados 1 y 2. Cancelar es un cambio de estado, no una baja. El estado lo cargan las administrativas a mano.

**RF-05** Modalidad: Presencial o Virtual.

**RF-06** Una clase puede tener de 1 a 5 materias asociadas simultáneamente (multi-materia).

**RF-07** Validar conflictos al agendar o modificar: disponibilidad del profesor, profesor bloqueado, profesor ya ocupado, alumno ya ocupado, feriados, profesor da la materia, y capacidad de aulas presenciales (máximo fácilmente modificable).

**RF-08** Las escrituras de clases se hacen en una transacción con lock de aplicación (sp_getapplock) por profesor y fecha, con índices únicos filtrados para no solapamiento. El cliente reintenta ante deadlock (1205) y timeout (1222).

**RF-09** Campo de descripción libre.

**RF-10** El purgado automático desaparece.

---

## 2. Clases Recurrentes / Fijas

**RF-11** Clase Recurrente: entre un profesor y un alumno (ej. todos los martes, o lunes y miércoles). Puede haber cambios particulares en alguna clase hija.
> Una clase fija es un template con un profesor y un alumno. Las ocurrencias se materializan como filas individuales en la tabla de reservas y cada una se modifica independientemente. Fecha de fin obligatoria (máximo 12 meses). El template no regenera: las series se modifican eligiendo un scope desde una clase hija.

**RF-12** Poder crear de a varias similares.

**RF-13** Poder modificar/eliminar varias clases similares, con opciones "Este evento", "Este evento y las próximas X clases" (con recuadro numérico), "Este evento hasta" (con calendario) y "Este evento y los posteriores".

**RF-14** Las clases fijas no se modifican. Solo sirven para crear las clases hijas y para una vista de clases fijas con día_semana, alumno, fecha_desde y fecha_hasta.

**RF-15** Solo se pueden eliminar eventos de Calendar de clases que todavía no empezaron. El calendario del profesor es el registro de lo ya dictado.

---

## 3. Clases Compartidas

**RF-16** Clase Compartida: hasta 4 alumnos con el mismo profesor y la misma materia. Cada alumno participante tiene su propia línea de clase vinculada a un grupo, con estado y pago independientes. La vista debe indicar el grupo y los alumnos para gestionar un estado por alumno. El precio al alumno es 0.85 del valor individual.

---

## 4. Gestión de Clases

**RF-17** Gestionar las clases, visualizar sus alumnos, día de la semana, cuántas clases tiene un alumno, etc.

**RF-18** Poder duplicar una clase.

**RF-19** Poder ver las clases de interés (filtros).

**RF-20** Filtros: por profesor, alumno, materia, modalidad, estado, rango de fechas y estado de pago.

---

## 5. Calendario del Sistema (Web)

**RF-21** Cargar y visualizar reuniones y eventos especiales administrativos.

**RF-22** Los bloqueos de profesores deben verse en el calendario.

**RF-23** Los feriados deben verse en el calendario.

**RF-24** Poder seleccionar si ver reuniones, clases, disponibilidad de profesores, o todos; sumando a cada opción si ver o no los bloqueos de los profesores y los huecos. Los feriados se ven siempre. En la vista de clases, los filtros actuales más filtros de pago. En la vista de disponibilidad, filtrar por profesor.
> El calendario tiene vistas Día y Semana con slots de 30 minutos y contadores Presenciales/Virtuales en Día.

**RF-25** Slots de 30 minutos y contadores de clases presenciales y virtuales simultáneas (vista Día).

---

## 6. Integración Google Calendar

**RF-26** Vincular cada clase a un evento de Google Calendar. Hay un calendario compartido por profesor y el instituto; los padres deben ser invitados a cada evento, los invitados deben poder seleccionarse, hasta 3 (correo principal, correo_alternativo1, correo_alternativo2).
> La integración es mediante la service account aprobada por gestion@educare.sbs (Workspace Business Starter). Ya configurada en GCP y con permisos en admin.google.com.

**RF-27** Cada clase fija asociada a un evento recurrente en Google Calendar. Al modificarlo siempre con la opción "Este evento"; la lógica de los otros scopes la implementa el sistema ejecutando varias veces "Este evento".
> Cada clase fija = un profesor = un master de Calendar (RRULE). Cada ocurrencia guarda el instance id (master_YYYYMMDDTHHMMSSZ). Google serializa las escrituras de una misma serie: dos patches en paralelo al mismo master dan 403. Ante un not_found de una instancia, no crear evento suelto: Google expande el RRULE con retraso.

**RF-28** Cada profesor tiene un color asignado que se refleja en su calendario de Google. Paleta optimizada por distancia perceptual (CIEDE2000).

**RF-29** Sincronización periódica unidireccional del sistema hacia Google Calendar. Nunca borra eventos; solo crea y actualiza. Se ejecuta manualmente con un botón de refresh en el calendario web, y cada cambio puntual en el sistema impacta en Google.

---

## 7. Alumnos

**RF-30** Buscar alumnos fácilmente.

**RF-31** Crear/modificar/eliminar alumnos.

**RF-32** Marcar alumno con CUD (Certificado Único de Discapacidad) para diferenciar ingresos en las métricas.

**RF-33** Hasta 3 números de teléfono por alumno, asociables independientemente a recordatorios de pago o de clases.

**RF-34** Hasta 3 correos por alumno para invitaciones de Calendar.

---

## 8. Profesores

**RF-35** Crear/modificar/eliminar profesores.

**RF-36** Buscar profesores fácilmente.

**RF-37** Bloquear profesores por día y hora, en días particulares o rangos de fechas.
> En v1 los bloqueos son por día completo. La granularidad por horario es nueva para v2.0.

**RF-38** Gestionar la disponibilidad de cada profesor. Desde que se modifica, clases futuras no pueden estar agendadas ni agendarse. Ver la disponibilidad en el calendario. La restricción debe validarse en el backend.

**RF-39** Relacionar cada profesor con una o varias materias.
> Los niveles no son solo primario y secundario: Educare también atiende universitario. Un id_materia identifica la terna materia × tipo_educación × nivel, no la materia sola (ej. MATEMÁTICA tiene unos 13 ids).

**RF-40** Cada profesor tiene un id de calendario de Google y un color hex asignado.

---

## 9. Materias

**RF-41** Crear, modificar y eliminar materias.

**RF-42** Cada materia se define por la terna nombre, tipo de educación (primario, secundario, universitario) y nivel (1-6 según corresponda; universitario no lleva nivel). El CRUD opera sobre la terna completa.

---

## 10. Pagos

**RF-43** Ver las clases pagadas de un alumno.

**RF-44** Ver las clases del mes X pagas de un alumno.

**RF-45** Cargar el pago de clase o clases. La relación pago-clase es 1:1 por el lado de la clase: cada clase tiene a lo sumo un pago, pero un pago puede cubrir varias clases. Un pago no se imputa a la clase hasta que cubre el monto completo. La tarifa al alumno depende de nivel × modalidad × forma de pago (transferencia o efectivo).
> Desde una pestaña de pagos o desde la clase, cargar el pago de esa clase o de un conjunto; al conjunto se le puede aplicar un descuento. El monto_total del pago es lo que entró a caja ya descontado, con el descuento_aplicado registrado en pesos. Invariantes: la suma de las formas de pago = monto_total, y la suma de los importes cobrados por clase = monto_total.
>
> Al cargar un pago, el estado de la clase pasa de "Pendiente de pago" a "Confirmada". Los estados 3 y 4 representan deuda del instituto con el alumno.

**RF-46** Vincular cada forma de pago con su comprobante (pdf o imagen). El comprobante va por línea de forma de pago, no por pago, porque para efectivo también se carga la imagen del recibo.

**RF-47** Cargar imágenes de recibos para pagos en efectivo.

**RF-48** Un pago se anula, no se borra. Se registra fecha de anulación, motivo y usuario que anuló.

**RF-49** Cargar pagos de reuniones.

**RF-50** Cargar cobros de reuniones (cobran eri y yami).

**RF-51** Cargar pagos de articulación.

**RF-52** Cargar cobros de articulación (cobran eri y yami).

**RF-53** Ver el historial de pagos de un alumno.

**RF-54** Ver el historial de cobros de un profesor.

**RF-55** Ver el historial de cobros de eri, yami, mari y marti (las 4 administrativas; eri es la coordinadora).

**RF-56** Registrar el medio de pago (transferencia, efectivo o saldo a favor de clase pasada) en cada pago. Para saldo de clase pasada se registran los minutos consumidos.

**RF-57** Gestionar el saldo a favor de alumnos con clases en estados 3 y 4. Nunca se devuelve plata; se devuelven minutos de clase. El saldo solo se origina en una clase cancelada con 100% o 50% a favor (no existe saldo por excedente de pago). El consumo de saldo se hace con UPDATE condicional en la misma transacción que el INSERT de forma de pago, para prevenir doble gasto.
> Al confirmar una clase se verifica si el alumno tiene saldo a favor y el sistema ofrece usarlo. Si se usa, la clase con saldo a favor pasa a "Cancelada - Resuelta" y la clase actual indica qué porcentaje se pagó con saldo y qué parte con comprobante.

---

## 11. Recordatorios

**RF-58** Recordatorios de clase asociados a un número; puede asociarse a hasta 3 números y enviarse a todos.

**RF-59** Recordatorios de pago asociados a un número, que puede diferir del de clases; hasta 3.

**RF-60** Dos tipos de recordatorio de clase por WhatsApp: "día anterior" (16:00 del día previo) y "1 hora antes" (chequeo cada 30 min entre 7:00 y 22:00). El del día anterior va solo al alumno; el profesor recibe solo el de 1 hora antes. Lo envía el backend.

**RF-61** El recordatorio de pago pendiente se envía a las 9:00 para clases en estado 2 con fecha hoy+3 días, solo al alumno. Lo envía el backend.

**RF-62** Notificaciones por WhatsApp al agendar o cancelar una clase desde el panel (no desde los crons).

---

## 12. Auditoría

**RF-63** Saber fácilmente quién hizo cada cosa. Logs de auditoría.

**RF-64** El log registra usuario (mari, yami, marti o eri), fecha/hora, acción, entidad afectada y valores anteriores/nuevos. Inmutable (append-only).

---

## 13. Métricas

Todas por mes, trimestre y año.

**RF-65** Facturación total.

**RF-66** Ganancia total.

**RF-67** Margen total.

**RF-68** Gasto administrativo (eri, yami, marti, mari), filtrable por administrativa.

**RF-69** Gasto en profesores, filtrable por profesor.

**RF-70** Gasto promedio por profesor.

**RF-71** Ingresos por alumnos con CUD y sin CUD.

**RF-72** Ingresos totales por alumno (cuánto ingresó un alumno en un período).

**RF-73** Ingreso promedio por alumno.

**RF-74** Cantidad de clases dictadas, con filtros por profesor, materia, modalidad y nivel.

**RF-75** Tasa de cancelación por profesor y por alumno.

**RF-76** Ocupación de aulas presenciales: porcentaje de uso por franja horaria y día de la semana.

---

## 14. Bot de WhatsApp

**RF-77** Actualmente apagado. El foco es la web.

**RF-78** Que el bot reconozca que se enviaron comprobantes y en una pestaña diga "Comprobantes a cargar".

---

## 15. Feriados

**RF-79** Crear, modificar y eliminar feriados. Se muestran siempre en el calendario. No se puede crear una clase en un día feriado.

---

## 16. Requerimientos No Funcionales

### Usabilidad

**RNF-01** Todo en una web, donde se ve lo del linktree (https://linktr.ee/institutoeducare) y hay un panel de ingreso con usuario y contraseña que valida y da acceso al panel de gestión.
> En v1 la autenticación es BasicAuth de Traefik con un solo usuario (educare_admin). Para v2.0 implica un sistema de autenticación propio.

**RNF-02** Responsive.

**RNF-03** Usable desde el teléfono móvil.

**RNF-04** Accesible: alt, ARIA, HTML semántico.

**RNF-05** Navegable por teclado.

### Arquitectura y stack

**RNF-06** Stack: JavaScript, React, Node.js/Express, SQL Server. De cero, no se migra código de v1.

**RNF-07** Hosting en VPS Contabo con Docker y GitHub Actions para CI/CD.

**RNF-08** Sin motor de búsqueda externo: SQL Server con índices y Full-Text Search alcanza.

**RNF-09** Caché solo en el frontend con React Query.

**RNF-10** WebSockets más adelante para el panel compartido entre administrativas, no para BI.

**RNF-11** DDD (Diseño Guiado por el Dominio): comprender y seguir las reglas del negocio.

**RNF-12** Arquitectura modular: DTO ↔ Controller ↔ Service ↔ Repository.

**RNF-13** Manejo profesional de errores. Dos middlewares: errorHandler y errorLogger. Express 5 sin try/catch; tareas asíncronas con async/await. El errorHandler garantiza RNF-17 (errores de negocio como HTTP 409, nunca 5xx).

### Seguridad

**RNF-14** Autenticación propia con contraseñas hasheadas. Sesiones con JWT o cookies seguras.

**RNF-15** Las usuarias del panel son las administrativas (eri, yami, mari, marti). Los profesores no usan el panel.

**RNF-16** Los secretos no van en texto plano en el código ni en configuración commiteada. Variables de entorno.

**RNF-17** Los errores de negocio que consume la UI se retornan como HTTP 409 con body JSON. Nunca 5xx para errores de dominio, porque Cloudflare reemplaza los 5xx por una página HTML y rompe el parsing del frontend.

**RF-80** El sistema debe poder pasar de un entorno de desarrollo a uno de producción mediante una variable en el .env.

**RF-81** El sistema debe contar con 3 usuarios de rol «administrativo» (mari, yami, marti), 1 usuario de rol «coordinador» (eri) y 1 usuario de rol «tester».

### Rendimiento

**RNF-18** La velocidad y la simplicidad de la UI son tan importantes como las funcionalidades. Las usuarias ya rechazaron Chatwoot por lento. Menos de 500 ms para operaciones comunes.

### Datos y migración

**RNF-19** Plan de migración de Google Sheets a SQL Server, preservando IDs y relaciones.

**RNF-20** Backups automáticos diarios a las 4am, almacenados también en la nube (Google Drive) para desacoplarse del disco del VPS.

### Zona horaria

**RNF-21** Toda la lógica de fecha/hora en America/Argentina/Buenos_Aires. Fechas en datetime2 de SQL Server.

### Páginas públicas

**RNF-22** /acerca, /privacidad y /terminos son públicas. El resto requiere login.

---

# Modelo de Datos
![DER](der.png)

Para crear la misma bd, en SQL Server 2025 Express ejecutar:
-- 1. Base de datos con la misma collation que producción
IF DB_ID(N'educare') IS NULL
BEGIN
    CREATE DATABASE [educare]
    COLLATE Modern_Spanish_CI_AS;
END
GO

-- 2. Login a nivel de instancia (equivalente a MSSQL_USER / MSSQL_PASSWORD)
USE [master];
GO

IF NOT EXISTS (SELECT 1 FROM sys.server_principals WHERE name = N'educare_app')
BEGIN
    CREATE LOGIN [educare_app]
    WITH PASSWORD = N'contrasena',
         CHECK_POLICY = ON,
         CHECK_EXPIRATION = OFF,
         DEFAULT_DATABASE = [educare];
END
GO

-- 3. Usuario dentro de la base educare y permisos típicos de app
USE [educare];
GO

IF NOT EXISTS (SELECT 1 FROM sys.database_principals WHERE name = N'educare_app')
BEGIN
    CREATE USER [educare_app] FOR LOGIN [educare_app];
END
GO

ALTER ROLE [db_datareader] ADD MEMBER [educare_app];
ALTER ROLE [db_datawriter] ADD MEMBER [educare_app];
ALTER ROLE [db_ddladmin] ADD MEMBER [educare_app];
GO

EXEC sp_configure 'show advanced options', 1;
RECONFIGURE;
EXEC sp_configure 'max server memory (MB)', 2048;
RECONFIGURE;
GO

SELECT
    d.name AS base,
    d.collation_name AS collation,
    (SELECT CAST(value_in_use AS INT)
     FROM sys.configurations
     WHERE name = 'max server memory (MB)') AS max_memory_mb
FROM sys.databases AS d
WHERE d.name = N'educare';

SELECT dp.name AS usuario, dp.type_desc
FROM educare.sys.database_principals AS dp
WHERE dp.name = N'educare_app';
