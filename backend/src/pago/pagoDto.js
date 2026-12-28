/*
 * Schema del body de POST /pagos.
 *
 * OJO: la request es multipart/form-data (viene con el archivo del
 * comprobante), asi que TODOS los campos llegan como string. De ahi los
 * z.coerce.*: con z.number() pelado, '1500' no valida nunca.
 *
 * Lo que entra es snake_case (como lo nombra la base y lo manda el front);
 * el repository trabaja en camelCase y el service hace el mapeo.
 */

import { z } from "zod"

const fechaISO = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Debe tener formato AAAA-MM-DD")

const lineaEfectivoOTransferencia = z.object({
    tipo_pago: z.enum(['efectivo', 'transferencia']),
    monto_pagado: z.coerce.number().positive(),
})

const lineaClasePasada = z.object({
    tipo_pago: z.literal('clase_pasada'),
    id_saldo: z.coerce.number().int().positive(),
    minutos_absorbidos: z.coerce.number().int().positive(),
    monto_pagado: z.coerce.number().max(0).default(0),
})

const lineaSchema = z.discriminatedUnion('tipo_pago', [
    lineaEfectivoOTransferencia,
    lineaClasePasada,
])

/*
 * multipart no sabe mandar objetos anidados: las lineas viajan como un
 * string JSON en un campo. Esto lo parsea y despues lo valida.
 */
const lineas = z.preprocess((valor, ctx) => {
    if (typeof valor !== 'string') return valor
    try {
        return JSON.parse(valor)
    } catch {
        ctx.addIssue({ code: 'custom', message: 'lineas debe ser un JSON valido' })
        return z.NEVER
    }
}, z.array(lineaSchema).min(1, "El pago necesita al menos una linea"))

export const pagoSchema = z.object({
    id_alumno: z.coerce.number().int().positive(),
    id_tipo_descuento: z.coerce.number().int().positive().nullish(),
    descuento_aplicado: z.coerce.number().min(0).default(0),
    fecha_pago: fechaISO,
    monto_total: z.coerce.number().min(0),
    lineas: lineas,
})

export default pagoSchema