import express from "express"
import { ProfesorController } from "./../profesor/profesorController.js"
import { profesorSchema } from "./../profesor/profesorDto.js"
import { validadorBody } from "./../middlewares/validarBody.js"

export default function profesorRouter(getController) {
    const router = express.Router()

    return router
}
