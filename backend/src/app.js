import express from 'express'
import cors from "cors"
import { notFoundHandler } from "./middlewares/notFoundHandler.js"
import { errorLogger } from "./middlewares/errorLogger.js"
import { errorHandler } from "./middlewares/errorHandler.js"
import { getLogger } from './logger.js'

export class App {
    app
    controllers = {}
    routes = []
    port
    host

    constructor(app, port, host) {
        this.app = app
        this.port = port
        this.host = host
        this.app.use(express.json())
        this.app.use(cors())
    }

    getApp() {
        return this.app
    }

    setController(controllerClass, controller) {
        this.controllers[controllerClass.name] = controller
    }

    getController(controllerClass) {
        const controller = this.controllers[controllerClass.name]
        if (!controller) {
            throw new Error(`Falta el controller ${controllerClass.name} para la ruta pedida.`)
        }
        return controller
    }

    addRoute(route) {
        this.routes.push(route)
    }

    configureRoutes() {
        this.routes.forEach(route => this.app.use('/', route(this.getController.bind(this))))
        this.app.use(notFoundHandler)
        this.app.use(errorLogger)
        this.app.use(errorHandler)
    }

    launch() {
        this.app.listen(this.port, this.host, () => {
            const logger = getLogger()
            logger.info(`Servidor corriendo en http://${this.host}:${this.port}`)
        })
    }
}

export default App