import { z } from 'zod'

export const cudCreacionSchema = z.strictObject({
    descripcion: z.string().trim().min(1).max(255),
})

export const cudSchema = cudCreacionSchema

export default cudSchema
