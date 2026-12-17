import express from "express"
import { PagoController } from "./../pago/pagoController.js"
import { pagoSchema } from "./../pago/pagoDto.js"
import { validadorBody } from "./../middlewares/validarBody.js"

export default function pagoRouter(getController) {
    const router = express.Router()

    return router
}
