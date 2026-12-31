import { CudRepository } from './cudRepository.js'
import { NotFoundError } from '../errors/AppError.js'

export class CudService {
    constructor({
        cudRepository = new CudRepository(),
    } = {}) {
        this.cudRepository = cudRepository
    }

    crear = async (datos, trx) => {
        return this.cudRepository.insertar(datos, trx)
    }

    asegurarQueExiste = async (idCud, trx) => {
        const cud = await this.cudRepository.obtenerPorId(idCud, trx)
        if (!cud) {
            throw new NotFoundError(`No existe el cud ${idCud}`)
        }
        return idCud
    }

    obtenerTodos = async () => {
        return this.cudRepository.obtenerTodos()
    }
}

export default CudService
