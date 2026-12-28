import express from "express"
import { AlumnoController } from "./../alumno/alumnoController.js"
import { alumnoSchema } from "./../alumno/alumnoDto.js"
import { validadorBody } from "./../middlewares/validarBody.js"

export default function alumnoRouter(getController) {
    const router = express.Router()

    router.route('/')
    .get(
        (req, res, next) => getController(AlumnoController).obtenerTodos(req, res, next))
    .post(validadorBody(alumnoSchema),
        (req, res, next) => getController(AlumnoController).crear(req, res, next))

    return router
}
