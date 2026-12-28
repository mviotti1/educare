import express from "express"
import healthRouter from "./healthRouter.js"
import authRouter from "./authRouter.js"
import usuarioRouter from "./usuarioRouter.js"
import alumnoRouter from "./alumnoRouter.js"
import profesorRouter from "./profesorRouter.js"
import materiaRouter from "./materiaRouter.js"
import temaMateriaRouter from "./temaMateriaRouter.js"
import pagoRouter from "./pagoRouter.js"
import pagoReunionRouter from "./pagoReunionRouter.js"
import pagoArticulacionRouter from "./pagoArticulacionRouter.js"
import saldoRouter from "./saldoRouter.js"
import liquidacionRouter from "./liquidacionRouter.js"
import reunionRouter from "./reunionRouter.js"
import articulacionRouter from "./articulacionRouter.js"
import calendarioRouter from "./calendarioRouter.js"
import feriadoRouter from "./feriadoRouter.js"
import colegioRouter from "./colegioRouter.js"
import tipoDescuentoRouter from "./tipoDescuentoRouter.js"
import tarifaRouter from "./tarifaRouter.js"
import materialRouter from "./materialRouter.js"
import parametroRouter from "./parametroRouter.js"
import profesionalRouter from "./profesionalRouter.js"
import comprobanteRouter from "./comprobanteRouter.js"
import auditoriaRouter from "./auditoriaRouter.js"
import metricaRouter from "./metricaRouter.js"
import claseRouter from "./claseRouter.js"

export default function router(getController) {
    const router = express.Router()

    router.use('/health', healthRouter())

    router.use('/auth', authRouter(getController))
    router.use('/usuarios', usuarioRouter(getController))
    router.use('/alumnos', alumnoRouter(getController))
    router.use('/profesores', profesorRouter(getController))
    router.use('/materias', materiaRouter(getController))
    router.use('/temas-materia', temaMateriaRouter(getController))
    router.use('/pagos', pagoRouter(getController))
    router.use('/pagos-reunion', pagoReunionRouter(getController))
    router.use('/pagos-articulacion', pagoArticulacionRouter(getController))
    router.use('/saldos', saldoRouter(getController))
    router.use('/liquidaciones', liquidacionRouter(getController))
    router.use('/reuniones', reunionRouter(getController))
    router.use('/articulaciones', articulacionRouter(getController))
    router.use('/calendario', calendarioRouter(getController))
    router.use('/feriados', feriadoRouter(getController))
    router.use('/colegios', colegioRouter(getController))
    router.use('/tipos-descuento', tipoDescuentoRouter(getController))
    router.use('/tarifas', tarifaRouter(getController))
    router.use('/materiales', materialRouter(getController))
    router.use('/parametros', parametroRouter(getController))
    router.use('/profesionales', profesionalRouter(getController))
    router.use('/comprobantes', comprobanteRouter(getController))
    router.use('/auditoria', auditoriaRouter(getController))
    router.use('/metricas', metricaRouter(getController))
    router.use('/clases', claseRouter(getController))

    return router
}
