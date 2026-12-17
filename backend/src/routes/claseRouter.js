import express from "express"
import { ClaseController } from "./../clase/claseController.js"
import { claseSchema } from "./../clase/claseDto.js"
import { validadorBody } from "./../middlewares/validadorBody.js"

export default function claseRouter(getController) {
    const router = express.Router()

    router.route('/')
        .post(validadorBody(claseSchema),
            (req, res, next) => getController(ClaseController).crear(req, res, next))
        .get(
            (req, res, next) => getController(ClaseController).obtenerTodos(req, res, next))

    return router
}
