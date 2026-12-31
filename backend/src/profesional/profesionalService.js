import { ProfesionalRepository } from './profesionalRepository.js'
import { NotFoundError } from '../errors/AppError.js'

export class ProfesionalService {
    constructor({
        profesionalRepository = new ProfesionalRepository(),
    } = {}) {
        this.profesionalRepository = profesionalRepository
    }

    crear = async (tipo, datos, trx) => {
        return this.profesionalRepository.insertar(tipo, datos, trx)
    }

    asegurarQueExiste = async (tipo, id, trx) => {
        const profesional = await this.profesionalRepository.obtenerPorId(tipo, id, trx)
        if (!profesional) {
            throw new NotFoundError(`No existe el profesional de ${tipo} con id ${id}`)
        }
        return id
    }

    obtenerTodos = async (tipo) => {
        return this.profesionalRepository.obtenerTodos(tipo)
    }
}

export default ProfesionalService
