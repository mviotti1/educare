import express from "express"
import { UsuarioController } from "./../usuario/usuarioController.js"
import { usuarioSchema } from "./../usuario/usuarioDto.js"
import { validadorBody } from "./../middlewares/validarBody.js"

export default function usuarioRouter(getController) {
    const router = express.Router()

    return router
}
