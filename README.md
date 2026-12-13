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
# Casos de Uso — Educare v2.0

Versión completa · Diciembre 2026

**Convenciones:**
- Los ítems sin marca son los que escribió mateo.
- Los ítems marcados con **[+]** fueron agregados en esta revisión.
- Los ítems marcados con **[✎]** fueron corregidos (se explica cada corrección al final).
- `«incluir»` = el caso base siempre ejecuta el incluido (obligatorio). La flecha va del base al incluido.
- `«extender»` = el caso extensión se ejecuta opcionalmente sobre el base (condicional). La flecha va de la extensión al base.
- **Actor por defecto:** Administrativa (eri, yami, mari, marti), salvo que se indique otro.

---

## 1. USUARIOS Y ROLES [+]

> Tablas: `usuario`. RF-81, RNF-01, RNF-14, RNF-15.

- Iniciar sesión (login) **[+]**
   - Validar credenciales `«incluir»` **[+]**
- Cerrar sesión (logout) **[+]**
- Crear usuario **[+]**
   - Asignar rol (administrativo, coordinador, tester) `«incluir»` **[+]**
   - Hashear contraseña `«incluir»` **[+]**
- Modificar usuario **[+]**
- Cambiar contraseña **[+]**
- Desactivar usuario (baja lógica) **[+]**
- Ver usuarios **[+]**

---

## 2. ALUMNOS

> Tablas: `alumno`, `cud`. RF-30 a RF-34.

- Crear alumno
   - Validar campos fundamentales `«incluir»`
   - Marcar CUD si corresponde `«extender»` **[+]** *(RF-32)*
   - Asociar colegio `«incluir»` **[+]** *(FK obligatoria a `colegio`)*
   - Asociar profesionales (psicopedagogía, fonoaudiología, psicología, terapia ocupacional) `«extender»` **[+]** *(FKs opcionales)*
- Modificar alumno
   - Validar campos fundamentales `«incluir»`
- Eliminar alumno [✎]
   - Validar que no tenga clases futuras `«incluir»`
   - Generar baja lógica (campo `activo = 0`) `«extender»` [✎] *(si tiene clases pasadas, no se puede borrar físicamente)*
- Ver alumnos *(RF-30)*
   - Filtrar `«extender»`
- Buscar alumno *(RF-30)* **[+]**

---

## 3. CONTACTOS DEL ALUMNO [+]

> Tablas: `telefono`, `correo`, `tutor`. RF-33, RF-34, RF-58, RF-59.

- Gestionar teléfonos del alumno **[+]** *(hasta 3; RF-33)*
   - Crear teléfono **[+]**
   - Modificar teléfono **[+]**
   - Eliminar teléfono **[+]**
- Asignar teléfonos a recordatorios de clase *(RF-33, RF-58)*
- Asignar teléfonos a recordatorios de pago *(RF-33, RF-59)*
- Gestionar correos del alumno **[+]** *(hasta 3; RF-34)*
   - Crear correo **[+]**
   - Modificar correo **[+]**
   - Eliminar correo **[+]**
- Asignar correos como invitados a eventos de Google Calendar *(RF-26, RF-34)*
- Gestionar tutores del alumno **[+]** *(tabla `tutor`: madre, padre, tutor)*
   - Crear tutor **[+]**
   - Modificar tutor **[+]**
   - Eliminar tutor **[+]**

---

## 4. PROFESORES

> Tablas: `profesor`, `bloque_disponibilidad`, `bloqueo`, `profesor_materia`. RF-35 a RF-40.

- Crear profesor
   - Validar campos fundamentales `«incluir»`
   - Asignar color de evento y calendario Google `«incluir»` **[+]** *(RF-28, RF-40)*
- Modificar profesor
   - Validar campos fundamentales `«incluir»`
- Eliminar profesor [✎]
   - Validar que no tenga clases futuras `«incluir»`
   - Generar baja lógica (campo `activo = 0`) `«extender»` [✎]
- Ver profesores *(RF-36)*
   - Filtrar `«extender»`
- Asignar materias al profesor *(RF-39)*
- Desasignar materias del profesor **[+]**
- Bloquear profesor *(RF-37)*
   - Validar que no tenga clases en los bloques bloqueados `«incluir»`
- Crear bloque de disponibilidad *(RF-38)*
- Modificar bloque de disponibilidad
   - Validar que no tenga clases en los bloques ya no disponibles `«incluir»`
- Eliminar bloque de disponibilidad
   - Validar que no tenga clases en los bloques ya no disponibles `«incluir»`

---

## 5. MATERIAS

> Tablas: `materia`, `tema_materia`. RF-41, RF-42.

- Crear materia *(opera sobre la terna tema × tipo_educación × curso)*
   - Validar que no sea repetida `«incluir»`
- Modificar materia
   - Validar que no haya clases futuras con dicha materia `«incluir»` [✎] *(agregué el `«incluir»` que faltaba)*
- Eliminar materia
   - Validar que no haya clases futuras con dicha materia `«incluir»`
   - Generar baja lógica (campo `activo = 0`) `«extender»` [✎]

---

## 6. CATÁLOGOS Y PARÁMETROS [+]

> Tablas: `feriados`, `colegio`, `tipo_descuento`, `tarifa_profesor`, `tarifa_alumno`, `tema_materia`, `material`, `parametro`, `cud`, `psicopedagogia`, `fonoaudiologia`, `psicologia`, `terapia_ocupacional`. RF-79.

### Feriados (RF-79) [+]
- Crear feriado **[+]**
- Modificar feriado **[+]**
- Eliminar feriado **[+]**
   - Validar que no haya clases impactadas `«incluir»` **[+]**
- Ver feriados **[+]**

### Colegios [+]
- Crear colegio **[+]**
- Modificar colegio **[+]**
- Desactivar colegio (baja lógica, campo `activo`) **[+]**
- Ver colegios **[+]**

### Tipos de descuento [+]
- Crear tipo de descuento **[+]**
- Modificar tipo de descuento **[+]**
- Cerrar vigencia de tipo de descuento **[+]** *(poner `vigente_hasta`)*
- Ver tipos de descuento **[+]**

### Tarifas [+]
- Crear tarifa de profesor **[+]** *(insertar nueva fila, cerrar la anterior con `vigente_hasta`)*
- Crear tarifa de alumno **[+]** *(ídem)*
- Ver tarifas vigentes **[+]**
- Ver historial de tarifas **[+]**

### Temas de materia [+]
- Crear tema de materia **[+]**
- Modificar tema de materia **[+]**
- Eliminar tema de materia **[+]**
   - Validar que no tenga materias asociadas `«incluir»` **[+]**

### Materiales [+]
- Crear material (link) **[+]**
- Modificar material **[+]**
- Eliminar material **[+]**
- Asociar material a clase **[+]** *(tabla `clase_material`)*

### Parámetros del sistema [+]
- Modificar parámetro **[+]** *(capacidad de aulas, máx. alumnos compartida, máx. materias por clase, etc.)*
- Ver parámetros **[+]**

### Profesionales de apoyo (CUD, psicopedagogía, fonoaudiología, psicología, terapia ocupacional) [+]
- Crear profesional **[+]**
- Modificar profesional **[+]**
- Eliminar profesional **[+]**
   - Validar que no tenga alumnos asociados `«incluir»` **[+]**

---

## 7. CLASES

> Tablas: `clase`, `clase_alumno`, `clase_materia`, `clase_material`, `clase_recurrente`, `clase_recurrente_dia`, `tipo_clase`. RF-01 a RF-20, RF-26, RF-27.

- Agendar clase *(RF-01, RF-07, RF-08)*
   - Crear evento Google Calendar `«incluir»` *(RF-26)*
   - Validar conflictos `«incluir»` *(RF-07)*
      - Validar feriados
      - Validar profesor ocupado
      - Validar disponibilidad profesor
      - Validar bloqueos profesor
      - Validar capacidad de aulas *(presencial)*
      - Validar profesor da la materia
      - Validar alumno ocupado
   - Validar que sea futura `«incluir»` [✎] *(ahora sin el "eliminar evento" debajo; ver correcciones)*
   - Asociar materias a la clase `«incluir»` **[+]** *(RF-06; hasta 5)*
   - Invitar correos del alumno al evento de Calendar `«incluir»` **[+]** *(RF-26)*
- Agendar clases recurrentes *(RF-11, RF-12, RF-27)*
   - Agendar clase `«incluir»`
   - Crear evento recurrente en Google Calendar `«incluir»` **[+]** *(RF-27, master RRULE)*
- Modificar clase recurrente con scope **[+]** *(RF-13)*
   - Opciones de scope: "este evento", "este y las próximas X", "este evento hasta", "este y los posteriores" **[+]**
   - Agendar clase `«incluir»` *(para validar cada clase afectada)* **[+]**
   - Actualizar evento Google Calendar `«incluir»` **[+]**
- Duplicar clase *(RF-18)*
   - Agendar clase `«incluir»`
- Modificar clase *(RF-01)* [✎]
   - Actualizar evento Google Calendar `«incluir»`
   - Validar conflictos `«incluir»`
   - ~~registrar pago~~ [✎] *(sacado de acá; "registrar pago" está en PAGOS, no es parte de modificar una clase)*
- Eliminar clase *(RF-01)*
   - Validar que sea futura `«incluir»`
   - Eliminar evento Google Calendar `«incluir»` [✎] *(movido acá desde "validar que sea futura", donde estaba mal ubicado)*
- Eliminar clases recurrentes con scope **[+]** *(RF-13)*
   - Eliminar clase `«incluir»` *(por cada clase afectada)* **[+]**
- Cambiar estado de clase (cancelar) **[+]** *(RF-04)*
   - Seleccionar estado (3: 100% a favor, 4: 50% a favor, 5: sin saldo) `«incluir»` **[+]**
   - Generar saldo a favor `«incluir»` **[+]** *(si estado 3 o 4; ver sección SALDO)*
   - Notificar por WhatsApp `«extender»` **[+]** *(RF-62)*
- Ver clases *(RF-17, RF-19)*
   - Filtrar `«extender»` *(RF-20: por profesor, alumno, materia, modalidad, estado, rango de fechas, estado de pago)*
- Ver clases fijas (templates recurrentes) **[+]** *(RF-14: día_semana, alumno, fecha_desde, fecha_hasta)*
- Buscar posibles slots bajo características *(RF-02)*
   - Buscar reemplazo `«extender»` *(RF-03)*
      - Agendar clase `«incluir»`
      - Eliminar clase original `«incluir»` **[+]**

---

## 8. CLASES COMPARTIDAS [+]

> Tabla: `clase_alumno` (múltiples alumnos en la misma `clase`). RF-16.

- Agendar clase compartida **[+]** *(hasta 4 alumnos, mismo profesor y materia)*
   - Agendar clase `«incluir»` **[+]**
   - Asociar alumnos al grupo `«incluir»` **[+]** *(una fila en `clase_alumno` por alumno)*
- Agregar alumno a clase compartida existente **[+]**
   - Validar máximo de alumnos `«incluir»` **[+]** *(parámetro `max_alumnos_clase_compartida`)*
- Quitar alumno de clase compartida **[+]**
- Ver grupo de clase compartida **[+]** *(qué alumnos participan, estado individual)*

> **Resuelto (2026-12-13):** en clase compartida, al alumno que cancela le queda lo que diga su estado: canceló 24 hs antes o más → 100% de saldo a favor (estado 3); canceló 3 hs antes → 50% de saldo a favor (estado 4). Misma regla que en clase individual.

---

## 9. SALDO A FAVOR [+]

> Tabla: `saldo`. RF-57. El único origen de un saldo es una clase cancelada con estado 3 (100%) o 4 (50%).

- Generar saldo a favor desde cancelación **[+]** *(automático al cambiar estado a 3 o 4; `id_clase_origen` NOT NULL)*
- Consultar saldo disponible de un alumno **[+]** *(índice `ix_saldo_disponible`)*
- Consumir saldo a favor **[+]** *(UPDATE condicional con `minutos_restantes >= @minutos` en la misma transacción que el pago; previene doble gasto)*
   - Cambiar estado de clase origen a "cancelada - resuelta" `«incluir»` **[+]** *(cuando `minutos_restantes` llega a 0)*
- Ver historial de saldos de un alumno **[+]** *(saldos generados, consumidos y vigentes)*

---

## 10. CALENDARIO

> RF-21 a RF-25, RF-29.

- Ver clases en calendario [✎] *(renombrado para distinguirlo de "ver clases" de la sección CLASES; son dos vistas distintas: esta es la temporal con slots de 30 min)*
   - Ver feriados *(siempre visibles; RF-23)*
   - Ver bloqueos de profesores `«extender»` *(RF-22)*
   - Filtrar clases `«extender»` *(RF-24: filtros actuales + estado de pago)*
   - Ver huecos de profesor `«extender»` *(RF-24)*
- Ver disponibilidad de profesores
   - Ver feriados
   - Filtrar por profesor `«extender»` *(RF-24)*
- Ver reuniones *(RF-21)*
   - Filtrar reuniones `«extender»`
- Ver eventos especiales administrativos *(RF-21)*
   - Ver feriados `«incluir»`
   - Filtrar por fecha `«extender»`
- Crear evento de reunión *(RF-21)*
   - Crear evento Google Calendar `«incluir»`
- Modificar evento de reunión **[+]**
   - Actualizar evento Google Calendar `«incluir»` **[+]**
- Eliminar evento de reunión **[+]**
   - Eliminar evento Google Calendar `«incluir»` **[+]**
- Crear evento especial administrativo *(RF-21)*
   - Crear evento Google Calendar `«incluir»` [✎] *(faltaba el `«incluir»`)*
- Modificar evento especial administrativo **[+]**
- Eliminar evento especial administrativo **[+]**
- Crear articulación **[+]** *(tabla `articulacion`: alumno, usuario, fecha, minutos, descripción)*
- Modificar articulación **[+]**
- Eliminar articulación **[+]**
- Refrescar Google Calendar *(RF-29; sincronización manual unidireccional)*

---

## 11. PAGOS

> Tablas: `pago`, `forma_de_pago`, `comprobante_alumno`, `tipo_descuento`, `detalle_pago_reunion`, `detalle_pago_articulacion`, `forma_de_pago_art_reunion`. RF-43 a RF-57.

### Pagos de clases

- Registrar pago de clase(s) *(RF-45, RF-46, RF-47, RF-56)* [✎]
   - Asociar clases al pago `«incluir»` *(1 pago puede cubrir N clases; relación 1:1 por el lado de la clase)*
   - Seleccionar método de pago `«incluir»` *(efectivo, transferencia o saldo a favor de clase pasada; puede ser mixto)* [✎]
   - Cargar comprobante/recibo por forma de pago `«incluir»` *(RF-46, RF-47)* [✎]
   - Seleccionar descuento `«extender»` [✎] *(es opcional, por eso `«extender»` y no `«incluir»`)*
   - Consumir saldo a favor `«extender»` *(RF-57)*
   - Cambiar estado de clases a "confirmada" `«incluir»` **[+]** *(RF-45: al pagar, estado pasa de 2 a 1)*
   - Notificar por WhatsApp `«extender»` **[+]** *(RF-62)*

### Anulación de pago [+]

- Anular pago **[+]** *(RF-48; se registra fecha, motivo y usuario de anulación)*
   - Revertir estado de clases a "pendiente de pago" `«incluir»` **[+]** *(las `clase_alumno` vuelven a `id_pago = NULL`)*
   - Devolver minutos consumidos de saldo `«incluir»` **[+]** *(si se usó saldo a favor)*

### Pagos de reuniones y articulaciones

- Registrar pago de reunión *(RF-49)*
   - **Actor:** Administrativa (eri o yami) *(RF-50)* **[+]**
   - Asociar reuniones al pago `«incluir»`
   - Seleccionar método de pago `«incluir»` *(efectivo o transferencia; sin saldo a favor)*  [✎]
   - Cargar comprobante/recibo `«incluir»` [✎]
   - Seleccionar descuento `«extender»` [✎]
- Registrar pago de articulación *(RF-51)*
   - **Actor:** Administrativa (eri o yami) *(RF-52)* **[+]**
   - Asociar horas y descripción al pago `«incluir»`
   - Seleccionar método de pago `«incluir»` [✎]
   - Cargar comprobante/recibo `«incluir»` [✎]
   - Seleccionar descuento `«extender»` [✎]

> **Resuelto (2026-12-13):** Las 3 administrativas tienen cobros por horas trabajadas. Los cobros de reuniones y articulaciones son extra y solo los puede cobrar yami o eri. RF-55 muestra el historial combinado de todas.

### Consultas de pagos

- Ver clases pagadas de un alumno *(RF-43)*
   - Filtrar `«extender»`
   - Filtrar por mes `«extender»` **[+]** *(RF-44)*
- Ver historial de pagos de un alumno *(RF-53)*
   - Filtrar `«extender»`
- Ver historial de cobros de un profesor *(RF-54)*
   - Filtrar `«extender»`
- Ver historial de cobros de eri, yami, marti y amri *(RF-55)*
   - Filtrar `«extender»`

---

## 12. DEUDA [+]

> ~~Vista: `v_deuda_alumno`~~ (eliminada en la última versión del script). Índice: `ix_clase_alumno_deuda`. La consulta de deuda se resuelve en el service.

- Ver panel de deuda por alumno **[+]** *(clases impagas con importe nominal calculado con tarifa transferencia)*
   - Filtrar por alumno `«extender»` **[+]**
   - Filtrar por rango de fechas `«extender»` **[+]**

---

## 13. LIQUIDACIÓN AL PROFESOR [+]

> Tablas: `liquidacion_por_clase`, `liquidacion_por_reunion`, `liquidacion_por_articulacion`, `comprobante_profesor`. Índice: `ix_liq_clase_pendiente`.

- Calcular liquidación por período **[+]** *(para cada clase pasada del profesor en el período)*
   - Determinar alumnos computables `«incluir»` **[+]** *(estados 1, 2 y 5; la clase ya debe haber pasado)*
   - Aplicar factor `«incluir»` **[+]** *(factor = 1 + 0.5 × (n − 1); n ≥ 1)*
   - Congelar datos en la fila `«incluir»` **[+]** *(duración, valor_hora_profesor, cantidad_alumnos_computados, factor_aplicado)*
- Ver liquidaciones pendientes **[+]**
- Ver liquidaciones por período y profesor **[+]**
- Pagar liquidación al profesor **[+]**
   - Cargar comprobante del profesor `«incluir»` **[+]** *(tabla `comprobante_profesor`)*
   - Registrar fecha de liquidación `«incluir»` **[+]** *(campo `fecha_liquidacion_clase`)*
- Corregir liquidación ya pagada **[+]** *(se edita directamente; no hay tabla de ajuste. El rastro queda en `auditoria`, que guarda los valores anteriores y nuevos de cada cambio)*
- Liquidar cobros de reuniones **[+]** *(tabla `liquidacion_por_reunion`; solo eri y yami)*
- Liquidar cobros de articulaciones **[+]** *(tabla `liquidacion_por_articulacion`; solo eri y yami)*

> mateo va a revisar `liquidacion_por_reunion` y `liquidacion_por_articulacion` aparte; las ve raras.

### Liquidación de administrativas por horas trabajadas (futuro) [+]

> Se integrará más adelante. La coordinadora aún no tomó las decisiones necesarias. Las 3 administrativas tienen un ingreso principal por horas trabajadas; no hay tabla en el DDL v5 todavía.

---

## 14. RECORDATORIOS

> RF-58 a RF-62. **Actor:** Sistema / Scheduler (cron del backend, no un actor humano). [✎]

### Recordatorios automáticos (cron)

- Recordatorio de pago pendiente — 3 días antes *(RF-61)* [✎]
   - **Disparador:** cron a las 9:00 **[+]**
   - Filtrar clases en estado 2 con fecha = hoy + 3 días `«incluir»` [✎]
   - Enviar recordatorio de pago a los números correspondientes del alumno `«incluir»` [✎]
- Recordatorio de clase — día anterior *(RF-60)* [✎]
   - **Disparador:** cron a las 16:00 **[+]**
   - Filtrar clases confirmadas o con pendiente de pago `«incluir»` [✎]
   - Enviar recordatorio de clase al alumno `«incluir»` [✎]
- Recordatorio de clase — 1 hora antes *(RF-60)* [✎]
   - **Disparador:** cron cada 30 min entre 7:00 y 22:00 **[+]**
   - Filtrar clases confirmadas o con pendiente de pago `«incluir»` [✎]
   - Enviar recordatorio de clase al alumno `«incluir»` [✎]
   - Enviar recordatorio de clase al profesor `«incluir»` [✎]

### Notificaciones instantáneas (RF-62) [+]

- Notificar al agendar una clase **[+]** *(al alumno, por WhatsApp)*
- Notificar al cancelar una clase **[+]** *(al alumno, por WhatsApp)*

---

## 15. INTEGRACIÓN CON WHATSAPP [+]

> Migrar los recordatorios que hoy están en n8n y rehacer las notificaciones de la v1. RF-58 a RF-62.

- Configurar proveedor de envío de WhatsApp **[+]** *(reemplaza n8n)*
- Enviar mensaje de WhatsApp **[+]** *(caso base que todos los recordatorios y notificaciones incluyen)*
   - Seleccionar números destino `«incluir»` **[+]** *(según asignación de `telefono.asignado_recordatorio_pago` / `asignado_recordatorio_clase`)*
   - Registrar envío y resultado `«incluir»` **[+]** *(para monitoreo y reintentos)*
- Reintentar envío fallido **[+]**
- Ver log de mensajes enviados **[+]**

---

## 16. AUDITORÍA [+]

> Tabla: `auditoria`. RF-63, RF-64. Inmutable (append-only).

- Registrar acción en log de auditoría **[+]** *(automático en cada INSERT/UPDATE/DELETE relevante)*
   - Registrar usuario, fecha/hora, operación (I/U/D), tabla afectada, valores anteriores y nuevos `«incluir»` **[+]**
- Consultar log de auditoría **[+]**
   - Filtrar por usuario `«extender»` **[+]**
   - Filtrar por tabla/entidad `«extender»` **[+]**
   - Filtrar por rango de fechas `«extender»` **[+]**
   - Filtrar por operación `«extender»` **[+]**
- Ver quién hizo un cambio específico **[+]** *(RF-63: "saber fácilmente quién hizo cada cosa")*

---

## 17. MÉTRICAS [+]

> RF-65 a RF-76. Todas por mes, trimestre y año.

- Ver facturación total **[+]** *(RF-65)*
- Ver ganancia total **[+]** *(RF-66)*
- Ver margen total **[+]** *(RF-67)*
- Ver gasto administrativo **[+]** *(RF-68)*
   - Filtrar por administrativa `«extender»` **[+]**
- Ver gasto en profesores **[+]** *(RF-69)*
   - Filtrar por profesor `«extender»` **[+]**
- Ver gasto promedio por profesor **[+]** *(RF-70)*
- Ver ingresos por alumnos con CUD y sin CUD **[+]** *(RF-71)*
- Ver ingresos totales por alumno **[+]** *(RF-72)*
- Ver ingreso promedio por alumno **[+]** *(RF-73)*
- Ver cantidad de clases dictadas **[+]** *(RF-74)*
   - Filtrar por profesor, materia, modalidad, nivel `«extender»` **[+]**
- Ver tasa de cancelación **[+]** *(RF-75)*
   - Por profesor `«extender»` **[+]**
   - Por alumno `«extender»` **[+]**
- Ver ocupación de aulas presenciales **[+]** *(RF-76: % de uso por franja horaria y día de la semana)*

---

## 18. MONITOREO / LOGS [+]

> Backlog. Monitoreo de la aplicación y logs centralizados del sistema.

- Ver logs del sistema (errores, warnings, peticiones) **[+]**
   - Filtrar por nivel (error, warn, info) `«extender»` **[+]**
   - Filtrar por rango de fechas `«extender»` **[+]**
   - Filtrar por endpoint/módulo `«extender»` **[+]**
- Ver estado de salud del sistema (health check) **[+]**
- Configurar alertas por errores críticos `«extender»` **[+]**

---

## 19. MCP (futuro)

> No se desarrolla ahora. Responde consultas y ejecuta órdenes mediante un chat con AI Gateway, base vectorial en SQL Server y SEO para agentes.

---

## 20. BOT DE WHATSAPP (futuro)

> No se desarrolla ahora. RF-77, RF-78. Actualmente apagado. Incluiría reconocimiento de comprobantes enviados por chat.

---
---

## Correcciones al árbol original

### 1. `«incluir»` vs `«extender»` en la cadena de pagos

**Problema:** En PAGOS, mateo escribió una cadena anidada:
```
registrar pago
  └ asociar clases al pago «incluir»
      └ seleccionar método de pago «incluir»
          └ seleccionar descuento «incluir»
              └ cargar comprobante/recibo «incluir»
```

Esto dice que "asociar clases" incluye "seleccionar método de pago", que a su vez incluye "seleccionar descuento", etc. Pero no es una cadena donde cada paso incluye al siguiente: son todos pasos del mismo caso "registrar pago". Además, seleccionar descuento es opcional, así que no puede ser `«incluir»`.

**Corrección:** Todos son hijos directos de "registrar pago": `asociar clases «incluir»`, `seleccionar método de pago «incluir»`, `cargar comprobante «incluir»`, `seleccionar descuento «extender»` (es opcional). Lo mismo para las tres variantes de pago (clases, reuniones, articulaciones).

### 2. "Generar baja lógica" como incluido de la validación

**Problema:** mateo puso "generar baja lógica" como `«incluir»` de "validar que no tenga clases futuras". En UML, eso dice que la validación siempre ejecuta la baja lógica, lo cual es incorrecto: la baja lógica es la alternativa a la eliminación física cuando la entidad tiene historial.

**Corrección:** "Generar baja lógica" es un `«extender»` de "eliminar alumno/profesor/materia": se dispara cuando la validación determina que no se puede borrar físicamente. Aplica solo a las 4 entidades que llevan campo `activo`: profesor, alumno, materia y colegio.

### 3. "Eliminar evento Google Calendar" como incluido de "validar que sea futura"

**Problema:** Dentro de "agendar clase", mateo puso:
```
validar que sea futura
  └ eliminar evento google calendar «incluir»
```

Eliminar el evento de Calendar no es parte de una validación. El rollback de un evento ya creado ante un fallo es compensación interna, no un caso de uso. Y eliminar el evento corresponde a "eliminar clase", no a la validación de fecha.

**Corrección:** "Validar que sea futura" queda como `«incluir»` limpio de "agendar clase", sin hijos. "Eliminar evento Google Calendar" se mueve a `«incluir»` de "eliminar clase".

### 4. "Registrar pago" duplicado en CLASES y PAGOS

**Problema:** "Registrar pago" aparece como hijo de "modificar clase" y también como caso propio en PAGOS.

**Corrección:** "Registrar pago" vive en PAGOS, una sola vez. Se sacó de "modificar clase". El pago se puede iniciar desde la vista de una clase, pero eso es navegación de la UI, no una relación de casos de uso.

### 5. "Consumir saldo → cambiar estado a cancelada resuelta → marcar como pagada con saldo a favor"

**Problema:** Esta cadena anidada en PAGOS mezcla el consumo de saldo con la operación de marcar una clase como pagada. "Cambiar estado a cancelada resuelta" se refiere a la clase ORIGEN del saldo (la que se canceló), no a la clase que se está pagando.

**Corrección:** "Consumir saldo a favor" es un `«extender»` de "registrar pago" (es opcional). "Cambiar estado de clase origen a cancelada resuelta" es un `«incluir»` del consumo de saldo (ver sección SALDO A FAVOR), y se dispara cuando `minutos_restantes` llega a 0.

### 6. "Ver clases" duplicado en CLASES y CALENDARIO

**Decisión:** Son dos casos de uso distintos con la misma entidad pero diferente presentación:
- **CLASES → "ver clases":** vista de lista/grilla con filtros tabulares (RF-17, RF-19, RF-20). Muestra datos de gestión: alumnos, estados, pagos.
- **CALENDARIO → "ver clases en calendario":** vista temporal con slots de 30 min, contadores presencial/virtual (RF-24, RF-25). Muestra la disposición horaria.

Los mantuve como dos casos separados y renombré el del calendario para que no haya ambigüedad.

### 7. Recordatorios sin actor humano

**Problema:** Los recordatorios estaban escritos como si un actor humano los ejecutara, pero son disparados por crons del backend.

**Corrección:** El actor es "Sistema / Scheduler". Cada recordatorio indica su disparador (cron con horario específico). Los separé de las notificaciones instantáneas (RF-62), que se disparan por una acción humana (agendar/cancelar clase).

### 8. Registrar pago de reunión/articulación sin actor ni origen

**Problema:** mateo marcó que estas líneas de entrada no tenían origen conectado en el diagrama.

**Corrección:** El actor es "Administrativa (eri o yami)" según RF-50 y RF-52. El disparador es que ya ocurrió una reunión o articulación y hay que registrar su cobro.

---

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
