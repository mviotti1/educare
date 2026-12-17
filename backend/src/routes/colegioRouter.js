import express from "express"
import { ColegioController } from "./../colegio/colegioController.js"
import { colegioSchema } from "./../colegio/colegioDto.js"
import { validadorBody } from "./../middlewares/validarBody.js"

export default function colegioRouter(getController) {
    const router = express.Router()

    return router
}
