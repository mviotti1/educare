function validadorBody(schema) {
    const resultado = schema.safeParse(req.body)
    if (!resultado.success) {
        const detalles = resultado.error.issues.map( i => ({
            cmapo: i.path.join("."),
            mensaje: i.mensaje
        }))
        throw new BadRequesError("Datos inválidos", detalles)
    }
    req.body = resultado.data
    next()
}