import express from "express"
import { MaterialController } from "./../material/materialController.js"
import { materialSchema } from "./../material/materialDto.js"
import { validadorBody } from "./../middlewares/validarBody.js"

export default function materialRouter(getController) {
    const router = express.Router()

    return router
}
