import { z } from 'zod'

export const colegioCreacionSchema = z.strictObject({
    nombre: z.string().trim().min(1).max(150),
    ubicacion: z.string().trim().max(255).nullish(),
    telefono: z.string().trim().max(50).nullish(),
    correo: z.email().max(150).nullish(),
})

// Body de POST /colegios.
export const colegioSchema = colegioCreacionSchema

export default colegioSchema
