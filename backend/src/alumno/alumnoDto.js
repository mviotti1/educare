import { z } from 'zod'

export const alumnoSchema = z.object({
    id_colegio: z.int(),
    id_cud: z.int(),
    id_psicopedagogia: z.int(),
    id_fonoaudiologia: z.int(),
    id_psicologia: z.int(),
    id_terapia_ocupacional: z.int(),
    id_tipo_educacion: z.int(),
    curso: z.enum([1, 2, 3, 4, 5, 6]),
    nombre: z.string(),
    apellido: z.string()
}).strict()