/*
 * Caso de uso: crear alumno (POST /alumnos).
 *
 * Dos partes:
 *   1. El DTO: que valide lo que tiene que validar, sobre todo ck_alumno_curso.
 *   2. El service: que resuelva bien cada referencia (id existente vs objeto a
 *      crear) y que arme el INSERT con los ids correctos.
 *
 * No toca la base: la transaccion y los services colaboradores se inyectan.
 */

import { describe, expect, it, jest } from '@jest/globals'

import { alumnoSchema } from '../../../src/alumno/alumnoDto.js'
import { AlumnoService } from '../../../src/alumno/alumnoService.js'
import { NotFoundError } from '../../../src/errors/AppError.js'

const alumnoValido = {
    nombre: 'Juan',
    apellido: 'Perez',
    id_tipo_educacion: 2,
    curso: 3,
    colegio: 7,
}

const erroresDe = (resultado) => resultado.error.issues.map(i => i.path.join('.'))

describe('alumnoSchema', () => {
    it('acepta el minimo: nombre, apellido, tipo de educacion, curso y colegio', () => {
        expect(alumnoSchema.safeParse(alumnoValido).success).toBe(true)
    })

    it('acepta entidades anidadas y las deja pasar tal cual', () => {
        const resultado = alumnoSchema.safeParse({
            ...alumnoValido,
            colegio: { nombre: 'San Jose' },
            cud: { descripcion: 'TEA nivel 1' },
            psicopedagogia: { nombre: 'Ana', telefono: '3511234567' },
            fonoaudiologia: null,
        })
        expect(resultado.success).toBe(true)
        expect(resultado.data.colegio).toEqual({ nombre: 'San Jose' })
        expect(resultado.data.fonoaudiologia).toBeNull()
    })

    it.each([
        ['falta el nombre', { ...alumnoValido, nombre: undefined }, 'nombre'],
        ['falta el colegio', { ...alumnoValido, colegio: undefined }, 'colegio'],
        ['tipo de educacion fuera del catalogo', { ...alumnoValido, id_tipo_educacion: 9 }, 'id_tipo_educacion'],
    ])('rechaza cuando %s', (_caso, body, campo) => {
        const resultado = alumnoSchema.safeParse(body)
        expect(resultado.success).toBe(false)
        expect(erroresDe(resultado)).toContain(campo)
    })

    // Espejo de ck_alumno_curso: 1 primaria, 2 secundaria llevan curso;
    // 3 tutoria, 4 universitario no.
    it.each([[1], [2]])('exige curso para id_tipo_educacion %i', (tipo) => {
        const resultado = alumnoSchema.safeParse({ ...alumnoValido, id_tipo_educacion: tipo, curso: undefined })
        expect(resultado.success).toBe(false)
        expect(erroresDe(resultado)).toContain('curso')
    })

    it.each([[3], [4]])('rechaza el curso para id_tipo_educacion %i', (tipo) => {
        const resultado = alumnoSchema.safeParse({ ...alumnoValido, id_tipo_educacion: tipo, curso: 4 })
        expect(resultado.success).toBe(false)
        expect(erroresDe(resultado)).toContain('curso')
    })

    it.each([[3], [4]])('acepta sin curso para id_tipo_educacion %i', (tipo) => {
        const resultado = alumnoSchema.safeParse({ ...alumnoValido, id_tipo_educacion: tipo, curso: undefined })
        expect(resultado.success).toBe(true)
    })

    it('rechaza un campo que no esta en el schema', () => {
        const resultado = alumnoSchema.safeParse({ ...alumnoValido, id_colegio: 7 })
        expect(resultado.success).toBe(false)
    })
})

// Doble de la transaccion: corre el callback con un trx de mentira.
const TRX = Symbol('trx')
const transaccionFalsa = (fn) => fn(TRX)

const armarService = ({ colegioExiste = true, psicologiaExiste = true } = {}) => {
    const alumnoRepository = {
        insertar: jest.fn().mockResolvedValue(42),
        obtenerPorId: jest.fn().mockResolvedValue({ id_alumno: 42, activo: true }),
    }
    const colegioService = {
        crear: jest.fn().mockResolvedValue(100),
        asegurarQueExiste: jest.fn(async (id) => {
            if (!colegioExiste) throw new NotFoundError(`No existe el colegio ${id}`)
            return id
        }),
    }
    const cudService = {
        crear: jest.fn().mockResolvedValue(200),
        asegurarQueExiste: jest.fn(async (id) => id),
    }
    const profesionalService = {
        crear: jest.fn().mockResolvedValue(300),
        asegurarQueExiste: jest.fn(async (tipo, id) => {
            if (tipo === 'psicologia' && !psicologiaExiste) {
                throw new NotFoundError(`No existe el profesional de ${tipo} con id ${id}`)
            }
            return id
        }),
    }
    const service = new AlumnoService({
        alumnoRepository,
        colegioService,
        cudService,
        profesionalService,
        transaccion: transaccionFalsa,
    })
    return { service, alumnoRepository, colegioService, cudService, profesionalService }
}

describe('AlumnoService.crear', () => {
    it('con ids existentes solo verifica, no crea nada', async () => {
        const { service, colegioService, cudService, alumnoRepository } = armarService()

        await service.crear({ ...alumnoValido, cud: 55 })

        expect(colegioService.asegurarQueExiste).toHaveBeenCalledWith(7, TRX)
        expect(colegioService.crear).not.toHaveBeenCalled()
        expect(cudService.asegurarQueExiste).toHaveBeenCalledWith(55, TRX)
        expect(cudService.crear).not.toHaveBeenCalled()
        expect(alumnoRepository.insertar).toHaveBeenCalledWith(
            expect.objectContaining({ idColegio: 7, idCud: 55 }),
            TRX
        )
    })

    it('con objetos anidados crea cada entidad y usa el id nuevo', async () => {
        const { service, colegioService, cudService, profesionalService, alumnoRepository } = armarService()

        await service.crear({
            ...alumnoValido,
            colegio: { nombre: 'San Jose' },
            cud: { descripcion: 'TEA' },
            psicopedagogia: { nombre: 'Ana' },
        })

        expect(colegioService.crear).toHaveBeenCalledWith({ nombre: 'San Jose' }, TRX)
        expect(cudService.crear).toHaveBeenCalledWith({ descripcion: 'TEA' }, TRX)
        expect(profesionalService.crear).toHaveBeenCalledWith('psicopedagogia', { nombre: 'Ana' }, TRX)
        expect(alumnoRepository.insertar).toHaveBeenCalledWith(
            expect.objectContaining({ idColegio: 100, idCud: 200, idPsicopedagogia: 300 }),
            TRX
        )
    })

    it('mezcla id existente y objeto a crear en el mismo alta', async () => {
        const { service, alumnoRepository } = armarService()

        await service.crear({
            ...alumnoValido,
            colegio: 7,
            psicologia: { nombre: 'Luz' },
        })

        expect(alumnoRepository.insertar).toHaveBeenCalledWith(
            expect.objectContaining({ idColegio: 7, idPsicologia: 300 }),
            TRX
        )
    })

    it('deja en null las referencias que no vienen', async () => {
        const { service, alumnoRepository, profesionalService } = armarService()

        await service.crear(alumnoValido)

        expect(profesionalService.crear).not.toHaveBeenCalled()
        expect(profesionalService.asegurarQueExiste).not.toHaveBeenCalled()
        expect(alumnoRepository.insertar).toHaveBeenCalledWith(
            expect.objectContaining({
                idCud: null,
                idPsicopedagogia: null,
                idFonoaudiologia: null,
                idPsicologia: null,
                idTerapiaOcupacional: null,
            }),
            TRX
        )
    })

    it('manda curso null cuando no corresponde', async () => {
        const { service, alumnoRepository } = armarService()

        await service.crear({ ...alumnoValido, id_tipo_educacion: 3, curso: undefined })

        expect(alumnoRepository.insertar).toHaveBeenCalledWith(
            expect.objectContaining({ curso: null, idTipoEducacion: 3 }),
            TRX
        )
    })

    it('tira NotFoundError y no inserta si el colegio no existe', async () => {
        const { service, alumnoRepository } = armarService({ colegioExiste: false })

        await expect(service.crear({ ...alumnoValido, colegio: 999 }))
            .rejects.toThrow(NotFoundError)
        expect(alumnoRepository.insertar).not.toHaveBeenCalled()
    })

    /*
     * El caso del rollback: el colegio anidado se crea y despues falla la
     * psicologia. Aca se verifica que el error sale del callback de la
     * transaccion sin llegar al INSERT del alumno; el rollback en si lo hace
     * knex y se prueba en el test de integracion.
     */
    it('corta antes de insertar el alumno si falla una referencia posterior', async () => {
        const { service, colegioService, alumnoRepository } = armarService({ psicologiaExiste: false })

        await expect(service.crear({
            ...alumnoValido,
            colegio: { nombre: 'Test rollback' },
            psicologia: 999,
        })).rejects.toThrow(NotFoundError)

        expect(colegioService.crear).toHaveBeenCalled()
        expect(alumnoRepository.insertar).not.toHaveBeenCalled()
    })

    it('devuelve el alumno completo leido dentro de la transaccion', async () => {
        const { service, alumnoRepository } = armarService()

        const alumno = await service.crear(alumnoValido)

        expect(alumnoRepository.obtenerPorId).toHaveBeenCalledWith(42, TRX)
        expect(alumno).toEqual({ id_alumno: 42, activo: true })
    })
})
