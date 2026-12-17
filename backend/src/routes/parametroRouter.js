import express from "express"
import { ParametroController } from "./../parametro/parametroController.js"
import { parametroSchema } from "./../parametro/parametroDto.js"
import { validadorBody } from "./../middlewares/validarBody.js"

export default function parametroRouter(getController) {
    const router = express.Router()

    return router
}
