import express from "express"
import { AuthController } from "./../auth/authController.js"
import { authSchema } from "./../auth/authDto.js"
import { validadorBody } from "./../middlewares/validarBody.js"

export default function authRouter(getController) {
    const router = express.Router()

    return router
}
