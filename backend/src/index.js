import express from 'express'
import { existsSync, readFileSync } from "node:fs"
import swaggerUi from "swagger-ui-express"
import { Server } from "./server.js"
import { getPool, closePool } from "./db.js"

//las variables de entorno las carga node con --env-file-if-exists=.env (ver package.json),
//asi que no hace falta dotenv: en el contenedor las inyecta el compose

//PORT lo pone el compose, NODE_PORT el .env.example. 0.0.0.0 porque adentro del contenedor hay
//que escuchar en todas las interfaces; el puerto se publica solo en 127.0.0.1
const port = process.env.PORT ?? process.env.NODE_PORT ?? 3000
const host = process.env.HOST ?? process.env.NODE_HOST ?? '0.0.0.0'

const server = new Server(express(), port, host)

//express.json() y cors() los pone el constructor del Server

//el front pega a /api/health y nginx reescribe /api/ -> / (ver frontend/nginx.conf), asi que
//aca la ruta es /health. no toca la base a proposito: responde aunque SQL Server este caido
server.app.get("/health", (request, response) => {
    response.status(200).json({
        status: "ok",
        timestamp: new Date().toISOString(),
    })
})

//readiness: /health dice que el proceso vive, /ready dice que ademas la base contesta.
//el catch es propio y no delega en el errorHandler porque un 503 de infraestructura tiene que
//salir igual en JSON, con el body que el front espera
server.app.get("/ready", async (request, response) => {
    try {
        const pool = await getPool()
        await pool.request().query("SELECT 1")
        return response.status(200).json({
            status: "ok",
            db: "up",
            timestamp: new Date().toISOString(),
        })
    } catch (err) {
        console.error("La base no responde:", err.message)
        return response.status(503).json({
            status: "error",
            db: "down",
            timestamp: new Date().toISOString(),
        })
    }
})

//el spec lo genera `npm run docs:swagger`; si todavia no se corrio, el server arranca igual
const apiDocsPath = new URL("../swagger-output.json", import.meta.url)
if (existsSync(apiDocsPath)) {
    const apiDocs = JSON.parse(readFileSync(apiDocsPath, "utf8"))
    server.app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(apiDocs))
} else {
    console.warn("Falta swagger-output.json: /api-docs no se monta. Corre `npm run docs:swagger`.")
}

/*
los controllers de los routers ya convertidos a factory se registran aca, y despues su router.
cuando src/clase/ deje de estar vacio queda asi:

    server.setController(ClaseController, new ClaseController(new ClaseService(new ClaseRepository())))
    server.addRoute(claseRouter)
*/

//configureRoutes cierra con notFoundHandler, errorLogger y errorHandler
server.configureRoutes()

//fail-fast: si la base no esta, no se levanta. el compose ya espera a que educare-db este healthy
try {
    await getPool()
    console.log("Conectado a SQL Server")
} catch (err) {
    console.error("No se pudo conectar a SQL Server:", err.message)
    await closePool()
    process.exit(1)
}

//en los tests supertest usa el app directo, no hace falta escuchar (y deja un handle abierto)
if (process.env.NODE_ENV !== "test") {
    server.launch()
}

//docker manda SIGTERM al parar el contenedor (init: true en el compose) y la terminal SIGINT
for (const signal of ["SIGTERM", "SIGINT"]) {
    process.on(signal, async () => {
        console.log(`${signal} recibido, cerrando...`)
        try {
            await server.close()
            await closePool()
            process.exit(0)
        } catch (err) {
            console.error("Error al cerrar:", err.message)
            process.exit(1)
        }
    })
}

export default server.app
