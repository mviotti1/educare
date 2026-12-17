import express from "express"
import { SaldoController } from "./../saldo/saldoController.js"
import { saldoSchema } from "./../saldo/saldoDto.js"
import { validadorBody } from "./../middlewares/validarBody.js"

export default function saldoRouter(getController) {
    const router = express.Router()

    return router
}
