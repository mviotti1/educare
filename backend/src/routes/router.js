import express from "express"
import claseRouter from "./claseRouter.js"

export default function router(getController) {
    const router = express.Router()

    router.use('/clases', claseRouter(getController))

    return router
}