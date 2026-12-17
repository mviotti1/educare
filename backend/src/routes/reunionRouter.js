import express from "express"
import { ReunionController } from "./../reunion/reunionController.js"
import { reunionSchema } from "./../reunion/reunionDto.js"
import { validadorBody } from "./../middlewares/validarBody.js"

export default function reunionRouter(getController) {
    const router = express.Router()

    return router
}
