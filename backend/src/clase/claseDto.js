import { z } from "zod"

export const claseSchema = z.object({
    idTipoClase: z.number().int().positive(),
    idClaseRecurrente: z.number().int().positive().nullish(),
    idProfesor: z.number().int().positive(),
    idEstadoClase: z.number().int().positive(),
    googleCalendarInstanceId: z.string().max(255).nullish(),
    linkClase: z.string().url().max(500).nullish(),
    fechaExacta: z.iso.date(),
    horaInicio: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
    duracion: z.union([30, 60, 90, 120, 150, 180].map(d => z.literal(d))),
    descripcion: z.string().max(500).nullish(),
})
