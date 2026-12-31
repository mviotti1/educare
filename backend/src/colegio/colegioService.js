import { ColegioRepository } from './colegioRepository.js'
import { NotFoundError } from '../errors/AppError.js'

export class ColegioService {
    constructor({
        colegioRepository = new ColegioRepository(),
    } = {}) {
        this.colegioRepository = colegioRepository
    }

    crear = async (datos, trx) => {
        return this.colegioRepository.insertar(datos, trx)
    }

    asegurarQueExiste = async (idColegio, trx) => {
        const colegio = await this.colegioRepository.obtenerPorId(idColegio, trx)
        if (!colegio) {
            throw new NotFoundError(`No existe el colegio ${idColegio}`)
        }
        return idColegio
    }

    obtenerTodos = async () => {
        return this.colegioRepository.obtenerTodos()
    }
}

export default ColegioService