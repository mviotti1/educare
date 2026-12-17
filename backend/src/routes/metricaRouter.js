import express from "express"
import { MetricaController } from "./../metrica/metricaController.js"
import { metricaSchema } from "./../metrica/metricaDto.js"
import { validadorBody } from "./../middlewares/validarBody.js"

export default function metricaRouter(getController) {
    const router = express.Router()

    return router
}
