import express from "express"
import { ArticulacionController } from "./../articulacion/articulacionController.js"
import { articulacionSchema } from "./../articulacion/articulacionDto.js"
import { validadorBody } from "./../middlewares/validarBody.js"

export default function articulacionRouter(getController) {
    const router = express.Router()

    return router
}
