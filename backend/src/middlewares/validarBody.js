import { BadRequestError } from "../errors/AppError.js"

export function validadorBody(schema) {
    return function (req, res, next) {
        const resultado = schema.safeParse(req.body)
        if (!resultado.success) {
            const detalles = resultado.error.issues.map(i => ({
                campo: i.path.join("."),
                mensaje: i.message
            }))
            throw new BadRequestError("Datos inválidos", detalles)
        }
        req.body = resultado.data
        next()
    }
}
