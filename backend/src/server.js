import express from "express"
import cors from "cors"
import { notFoundHandler } from "./middlewares/notFoundHandler.js"
import { errorLogger } from "./middlewares/errorLogger.js"
import { errorHandler } from "./middlewares/errorHandler.js"

/*
el server junta las tres cosas que antes vivian sueltas en index.js: el app de express, los
controllers y las rutas. la gracia es que una ruta no es un router ya armado sino una funcion
que recibe getController: asi el router no sabe que instancia de controller le toca, y un test
puede registrar una con los repositorios mockeados sin tocar el router.
no sabe nada de la base: conectarse a SQL Server (getPool) y cerrar el pool sigue siendo tarea
de index.js
*/
export class Server {
    #app
    #controllers = {}
    #routes = []
    #httpServer = null

    constructor(app, port, host) {
        this.#app = app
        this.port = port
        this.host = host
        this.#app.use(express.json())
        this.#app.use(cors())
    }

    get app() {
        return this.#app
    }

    //la clave es el nombre de la clase y no la clase misma: en un test el controller es otra
    //instancia pero de la misma clase, y el router la pide por clase
    setController(controllerClass, controller) {
        this.#controllers[controllerClass.name] = controller
    }

    getController(controllerClass) {
        const controller = this.#controllers[controllerClass.name]
        if (!controller) {
            throw new Error(`Falta el controller ${controllerClass.name} para la ruta pedida.`)
        }
        return controller
    }

    addRoute(route) {
        this.#routes.push(route)
    }

    /*
    recien aca se arman los routers, y la cadena de error va despues de todos ellos: el
    notFoundHandler tiene que ser lo ultimo que mira un request que no matcheo nada.
    lo que se registre a mano sobre server.app (health, ready, swagger) va antes de llamar a esto
    */
    configureRoutes() {
        this.#routes.forEach(route => this.#app.use(route(this.getController.bind(this))))
        this.#app.use(notFoundHandler)
        this.#app.use(errorLogger)
        this.#app.use(errorHandler)
    }

    launch() {
        this.#httpServer = this.#app.listen(this.port, this.host, () => {
            console.log(`Servidor corriendo en http://${this.host}:${this.port}`)
        })
        return this.#httpServer
    }

    /*
    deja de aceptar conexiones y espera a que terminen las que estan en vuelo. el pool de la
    base no se toca aca a proposito: eso lo hace index.js con closePool()
    */
    async close() {
        if (!this.#httpServer) return
        const httpServer = this.#httpServer
        this.#httpServer = null
        await new Promise((resolve, reject) => {
            httpServer.close(err => (err ? reject(err) : resolve()))
        })
    }
}
