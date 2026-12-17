import express from "express"
import { PagoReunionController } from "./../pagoReunion/pagoReunionController.js"
import { pagoReunionSchema } from "./../pagoReunion/pagoReunionDto.js"
import { validadorBody } from "./../middlewares/validarBody.js"

export default function pagoReunionRouter(getController) {
    const router = express.Router()

    return router
}
