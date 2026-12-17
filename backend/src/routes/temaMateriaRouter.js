import express from "express"
import { TemaMateriaController } from "./../temaMateria/temaMateriaController.js"
import { temaMateriaSchema } from "./../temaMateria/temaMateriaDto.js"
import { validadorBody } from "./../middlewares/validarBody.js"

export default function temaMateriaRouter(getController) {
    const router = express.Router()

    return router
}
