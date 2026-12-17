import express from "express"
import { AuditoriaController } from "./../auditoria/auditoriaController.js"
import { auditoriaSchema } from "./../auditoria/auditoriaDto.js"
import { validadorBody } from "./../middlewares/validarBody.js"

export default function auditoriaRouter(getController) {
    const router = express.Router()

    return router
}
