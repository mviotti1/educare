import { tabla, idDevuelto } from '../../database/helpers.js'

export class CudRepository {

    insertar = async ({ descripcion }, trx) => {
        const filas = await tabla('cud', trx)
            .insert({ descripcion: descripcion })
            .returning('id_cud')
        return idDevuelto(filas, 'id_cud')
    }

    obtenerPorId = async (idCud, trx) => {
        return tabla('cud', trx)
            .where({ id_cud: idCud })
            .first('id_cud', 'descripcion')
    }

    obtenerTodos = async (trx) => {
        return tabla('cud', trx).select('*')
    }
}

export default CudRepository