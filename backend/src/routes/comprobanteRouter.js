import express from "express"
import { ComprobanteController } from "./../comprobante/comprobanteController.js"
import { comprobanteSchema } from "./../comprobante/comprobanteDto.js"
import { validadorBody } from "./../middlewares/validarBody.js"

export default function comprobanteRouter(getController) {
    const router = express.Router()

    return router
}
