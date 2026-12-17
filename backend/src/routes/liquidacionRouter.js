import express from "express"
import { LiquidacionController } from "./../liquidacion/liquidacionController.js"
import { liquidacionSchema } from "./../liquidacion/liquidacionDto.js"
import { validadorBody } from "./../middlewares/validarBody.js"

export default function liquidacionRouter(getController) {
    const router = express.Router()

    return router
}
