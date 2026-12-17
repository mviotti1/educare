import express from "express"
import { TarifaController } from "./../tarifa/tarifaController.js"
import { tarifaSchema } from "./../tarifa/tarifaDto.js"
import { validadorBody } from "./../middlewares/validarBody.js"

export default function tarifaRouter(getController) {
    const router = express.Router()

    return router
}
