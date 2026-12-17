import express from 'express'
import App from './app.js'
import router from './routes/router.js'
import { ClaseController } from './clase/claseController.js'


const port = process.env.NODE_PORT ?? '3000'
const host = process.env.NODE_HOST ?? 'localhost'
const app = new App(express(), port, host)

app.setController(ClaseController, new ClaseController())
app.addRoute(router)
app.configureRoutes()

app.launch()