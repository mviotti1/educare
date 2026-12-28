import multer from "multer"
import { AppError } from "../errors/AppError.js"

// Los MulterError no son AppError, asi que sin esto un archivo de 30 MB
// terminaba en un 500 generico en vez de un 400 que explique que paso.
const MENSAJES_MULTER = {
    LIMIT_FILE_SIZE: "El archivo supera el tamaño maximo permitido (10 MB)",
    LIMIT_FILE_COUNT: "Se envio mas de un archivo",
    LIMIT_UNEXPECTED_FILE: "Campo de archivo inesperado",
    LIMIT_PART_COUNT: "Demasiadas partes en el formulario",
    LIMIT_FIELD_KEY: "Nombre de campo demasiado largo",
    LIMIT_FIELD_VALUE: "Valor de campo demasiado largo",
    LIMIT_FIELD_COUNT: "Demasiados campos en el formulario",
}

export function errorHandler(err, req, res, next) {
    if (res.headersSent) {
        return next(err)
    }
    if (err instanceof AppError) {
        return res.status(err.statusCode).json({
            status: err.status,
            message: err.message,
            details: err.details,
            timestamp: err.timestamp,
        })
    }
    if (err instanceof multer.MulterError) {
        return res.status(400).json({
            status: "fail",
            message: MENSAJES_MULTER[err.code] ?? "Error al subir el archivo",
            details: { campo: err.field, codigo: err.code },
            timestamp: new Date().toISOString(),
        })
    }
    return res.status(500).json({
        status: "error",
        message: "Error interno del servidor",
        timestamp: new Date().toISOString(),
    })
}