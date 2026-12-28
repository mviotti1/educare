import express from "express"

export default function healthRouter() {
    const router = express.Router()

    router.get('/', (req, res) => {
        res.status(200).json({
            status: "ok",
            uptime: Math.floor(process.uptime()),
            timestamp: new Date().toISOString(),
        })
    })

    return router
}