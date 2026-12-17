import express from "express"
import { TipoDescuentoController } from "./../tipoDescuento/tipoDescuentoController.js"
import { tipoDescuentoSchema } from "./../tipoDescuento/tipoDescuentoDto.js"
import { validadorBody } from "./../middlewares/validarBody.js"

export default function tipoDescuentoRouter(getController) {
    const router = express.Router()

    return router
}
