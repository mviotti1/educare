import express from "express"
import { PagoArticulacionController } from "./../pagoArticulacion/pagoArticulacionController.js"
import { pagoArticulacionSchema } from "./../pagoArticulacion/pagoArticulacionDto.js"
import { validadorBody } from "./../middlewares/validarBody.js"

export default function pagoArticulacionRouter(getController) {
    const router = express.Router()

    return router
}
