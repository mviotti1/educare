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
