import express from "express"
import { FeriadoController } from "./../feriado/feriadoController.js"
import { feriadoSchema } from "./../feriado/feriadoDto.js"
import { validadorBody } from "./../middlewares/validarBody.js"

export default function feriadoRouter(getController) {
    const router = express.Router()

    return router
}
