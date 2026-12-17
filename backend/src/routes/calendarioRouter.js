import express from "express"
import { CalendarioController } from "./../calendario/calendarioController.js"
import { calendarioSchema } from "./../calendario/calendarioDto.js"
import { validadorBody } from "./../middlewares/validarBody.js"

export default function calendarioRouter(getController) {
    const router = express.Router()

    return router
}
