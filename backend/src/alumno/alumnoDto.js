/*
 * Schema del body de POST /alumnos.
 *
 * El alumno cuelga de colegio (FK obligatoria) y, opcionalmente, de un cud y
 * de cuatro profesionales de apoyo. Cuando se da de alta un alumno esas
 * entidades muchas veces todavia no existen, asi que cada una de esas
 * referencias acepta dos formas:
 *
 *   colegio: 7                      -> id de una fila que ya existe
 *   colegio: { nombre: "San Jose" } -> se crea la fila en la misma transaccion
 *
 * Es JSON (no multipart como pagoDto), asi que los numeros llegan como
 * numeros: nada de z.coerce. Ademas coerce seria peligroso aca, porque
 * Number(null) es 0 y Number({}) es NaN, y eso ensuciaria la union.
 */

import { z } from 'zod'
import { colegioCreacionSchema } from '../colegio/colegioDto.js'
import { cudCreacionSchema } from '../cud/cudDto.js'
import { profesionalCreacionSchema } from '../profesional/profesionalDto.js'
import { TIPOS_PROFESIONAL } from '../profesional/profesional.js'

// id existente u objeto para crear. El orden importa poco porque las dos
// ramas son disjuntas (number vs object), pero se deja el id primero porque
// es el caso normal desde el frontend.
const referencia = (esquemaCreacion) => z.union([
    z.number().int().positive(),
    esquemaCreacion,
])

/*
 * Catalogo de ID fijo del DDL: 1 primaria, 2 secundaria, 3 tutoria,
 * 4 universitario. Al estar fijado aca no hace falta ir a la base a
 * verificar la FK.
 */
export const TIPO_EDUCACION = {
    PRIMARIA: 1,
    SECUNDARIA: 2,
    TUTORIA: 3,
    UNIVERSITARIO: 4,
}

// Los dos tipos que llevan curso, segun ck_alumno_curso.
const TIPOS_CON_CURSO = [TIPO_EDUCACION.PRIMARIA, TIPO_EDUCACION.SECUNDARIA]

const camposAlumno = {
    nombre: z.string().trim().min(1).max(100),
    apellido: z.string().trim().min(1).max(100),
    id_tipo_educacion: z.union(
        Object.values(TIPO_EDUCACION).map(valor => z.literal(valor))
    ),
    curso: z.number().int().min(1).max(6).nullish(),
    colegio: referencia(colegioCreacionSchema),
    cud: referencia(cudCreacionSchema).nullish(),
}

// Las cuatro referencias a profesionales son identicas; se arman del mapa
// para no repetir la misma linea cuatro veces.
for (const tipo of Object.keys(TIPOS_PROFESIONAL)) {
    camposAlumno[tipo] = referencia(profesionalCreacionSchema).nullish()
}

/*
 * Espeja ck_alumno_curso del DDL. Sin esto, mandar curso con tipo tutoria
 * pasa la validacion y lo rechaza la base con un error 547 que termina en un
 * 500 generico.
 */
const validarCurso = (datos, ctx) => {
    const llevaCurso = TIPOS_CON_CURSO.includes(datos.id_tipo_educacion)
    const tieneCurso = datos.curso !== null && datos.curso !== undefined

    if (llevaCurso && !tieneCurso) {
        ctx.addIssue({
            code: 'custom',
            path: ['curso'],
            message: 'Es obligatorio para primaria y secundaria, y va de 1 a 6',
        })
    }
    if (!llevaCurso && tieneCurso) {
        ctx.addIssue({
            code: 'custom',
            path: ['curso'],
            message: 'Tutoria y universitario no llevan curso',
        })
    }
}

export const alumnoSchema = z.strictObject(camposAlumno).superRefine(validarCurso)

export default alumnoSchema