import express from "express"
import { PagoController } from "./../pago/pagoController.js"
import { pagoSchema } from "./../pago/pagoDto.js"
import { validadorBody } from "./../middlewares/validarBody.js"
import { upload } from "./../../config/multer.js"

export default function pagoRouter(getController) {
    const router = express.Router()

    router.route('/')
        .get(
            (req, res, next) => getController(PagoController).obtenerTodos(req, res, next))
        .post(upload.single('comprobante'), validadorBody(pagoSchema),
            (req, res, next) => getController(PagoController).crear(req, res, next))

    router.route('/:id')
        .get(
            (req, res, next) => getController(PagoController).obtenerPorId(req, res, next))

    return router
}
