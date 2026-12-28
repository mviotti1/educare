import express from 'express'
import App from './app.js'
import router from './routes/router.js'

import { AuthController } from './auth/authController.js'
import { UsuarioController } from './usuario/usuarioController.js'
import { AlumnoController } from './alumno/alumnoController.js'
import { ProfesorController } from './profesor/profesorController.js'
import { MateriaController } from './materia/materiaController.js'
import { TemaMateriaController } from './temaMateria/temaMateriaController.js'
import { PagoController } from './pago/pagoController.js'
import { PagoReunionController } from './pagoReunion/pagoReunionController.js'
import { PagoArticulacionController } from './pagoArticulacion/pagoArticulacionController.js'
import { SaldoController } from './saldo/saldoController.js'
import { LiquidacionController } from './liquidacion/liquidacionController.js'
import { ReunionController } from './reunion/reunionController.js'
import { ArticulacionController } from './articulacion/articulacionController.js'
import { CalendarioController } from './calendario/calendarioController.js'
import { FeriadoController } from './feriado/feriadoController.js'
import { ColegioController } from './colegio/colegioController.js'
import { TipoDescuentoController } from './tipoDescuento/tipoDescuentoController.js'
import { TarifaController } from './tarifa/tarifaController.js'
import { MaterialController } from './material/materialController.js'
import { ParametroController } from './parametro/parametroController.js'
import { ProfesionalController } from './profesional/profesionalController.js'
import { ComprobanteController } from './comprobante/comprobanteController.js'
import { AuditoriaController } from './auditoria/auditoriaController.js'
import { MetricaController } from './metrica/metricaController.js'
import { ClaseController } from './clase/claseController.js'

const port = process.env.NODE_PORT ?? '3000'
const host = process.env.NODE_HOST ?? 'localhost'
const app = new App(express(), port, host)

app.setController(AuthController, new AuthController())
app.setController(UsuarioController, new UsuarioController())
app.setController(AlumnoController, new AlumnoController())
app.setController(ProfesorController, new ProfesorController())
app.setController(MateriaController, new MateriaController())
app.setController(TemaMateriaController, new TemaMateriaController())
app.setController(PagoController, new PagoController())
app.setController(PagoReunionController, new PagoReunionController())
app.setController(PagoArticulacionController, new PagoArticulacionController())
app.setController(SaldoController, new SaldoController())
app.setController(LiquidacionController, new LiquidacionController())
app.setController(ReunionController, new ReunionController())
app.setController(ArticulacionController, new ArticulacionController())
app.setController(CalendarioController, new CalendarioController())
app.setController(FeriadoController, new FeriadoController())
app.setController(ColegioController, new ColegioController())
app.setController(TipoDescuentoController, new TipoDescuentoController())
app.setController(TarifaController, new TarifaController())
app.setController(MaterialController, new MaterialController())
app.setController(ParametroController, new ParametroController())
app.setController(ProfesionalController, new ProfesionalController())
app.setController(ComprobanteController, new ComprobanteController())
app.setController(AuditoriaController, new AuditoriaController())
app.setController(MetricaController, new MetricaController())
app.setController(ClaseController, new ClaseController())

app.addRoute(router)
app.configureRoutes()

app.launch()

export default app