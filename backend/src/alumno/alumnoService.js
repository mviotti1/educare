import { withTransaction } from '../../database/knex.js'
import { AlumnoRepository } from './alumnoRepository.js'
import { ColegioService } from '../colegio/colegioService.js'
import { CudService } from '../cud/cudService.js'
import { ProfesionalService } from '../profesional/profesionalService.js'
import { TIPOS_PROFESIONAL } from '../profesional/profesional.js'

const resolverReferencia = async (valor, { crear, verificar }) => {
    if (valor === null || valor === undefined) {
        return null
    }
    if (typeof valor === 'number') {
        return verificar(valor)
    }
    return crear(valor)
}

export class AlumnoService {
    constructor({
        alumnoRepository = new AlumnoRepository(),
        colegioService = new ColegioService(),
        cudService = new CudService(),
        profesionalService = new ProfesionalService(),
        transaccion = withTransaction,
    } = {}) {
        this.alumnoRepository = alumnoRepository
        this.colegioService = colegioService
        this.cudService = cudService
        this.profesionalService = profesionalService
        this.transaccion = transaccion
    }

    crear = async (datos) => {
        return this.transaccion(async (trx) => {
            const idColegio = await resolverReferencia(datos.colegio, {
                crear: (nuevo) => this.colegioService.crear(nuevo, trx),
                verificar: (id) => this.colegioService.asegurarQueExiste(id, trx),
            })

            const idCud = await resolverReferencia(datos.cud, {
                crear: (nuevo) => this.cudService.crear(nuevo, trx),
                verificar: (id) => this.cudService.asegurarQueExiste(id, trx),
            })

            const idsProfesionales = {}
            for (const tipo of Object.keys(TIPOS_PROFESIONAL)) {
                idsProfesionales[tipo] = await resolverReferencia(datos[tipo], {
                    crear: (nuevo) => this.profesionalService.crear(tipo, nuevo, trx),
                    verificar: (id) => this.profesionalService.asegurarQueExiste(tipo, id, trx),
                })
            }

            const idAlumno = await this.alumnoRepository.insertar({
                idColegio: idColegio,
                idTipoEducacion: datos.id_tipo_educacion,
                nombre: datos.nombre,
                apellido: datos.apellido,
                curso: datos.curso ?? null,
                idCud: idCud,
                idPsicopedagogia: idsProfesionales.psicopedagogia,
                idFonoaudiologia: idsProfesionales.fonoaudiologia,
                idPsicologia: idsProfesionales.psicologia,
                idTerapiaOcupacional: idsProfesionales.terapia_ocupacional,
            }, trx)
            return this.alumnoRepository.obtenerPorId(idAlumno, trx)
        })
    }

    obtenerTodos = async () => {
        return await this.alumnoRepository.obtenerTodos()
    }
}

export default AlumnoService