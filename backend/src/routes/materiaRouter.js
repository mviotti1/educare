import express from "express"
import { MateriaController } from "./../materia/materiaController.js"
import { materiaSchema } from "./../materia/materiaDto.js"
import { validadorBody } from "./../middlewares/validarBody.js"

export default function materiaRouter(getController) {
    const router = express.Router()

    return router
}
