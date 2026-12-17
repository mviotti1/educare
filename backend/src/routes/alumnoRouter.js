import express from "express"
import { AlumnoController } from "./../alumno/alumnoController.js"
import { alumnoSchema } from "./../alumno/alumnoDto.js"
import { validadorBody } from "./../middlewares/validarBody.js"

export default function alumnoRouter(getController) {
    const router = express.Router()

    return router
}
