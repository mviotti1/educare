import express from "express"
import { ProfesionalController } from "./../profesional/profesionalController.js"
import { profesionalSchema } from "./../profesional/profesionalDto.js"
import { validadorBody } from "./../middlewares/validarBody.js"

export default function profesionalRouter(getController) {
    const router = express.Router()

    return router
}
