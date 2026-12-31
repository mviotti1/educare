import { z } from 'zod'

export const profesionalCreacionSchema = z.strictObject({
    nombre: z.string().trim().min(1).max(150),
    telefono: z.string().trim().max(50).nullish(),
})

export const profesionalSchema = profesionalCreacionSchema

export default profesionalSchema
