import { tabla, idDevuelto } from '../../database/helpers.js'

export class ColegioRepository {

    insertar = async ({ nombre, ubicacion = null, telefono = null, correo = null }, trx) => {
        const filas = await tabla('colegio', trx)
            .insert({
                nombre: nombre,
                ubicacion: ubicacion,
                telefono: telefono,
                correo: correo,
            })
            .returning('id_colegio')
        return idDevuelto(filas, 'id_colegio')
    }

    obtenerPorId = async (idColegio, trx) => {
        return tabla('colegio', trx)
            .where({ id_colegio: idColegio })
            .first('id_colegio', 'nombre', 'ubicacion', 'telefono', 'correo', 'activo')
    }

    obtenerTodos = async (trx) => {
        return tabla('colegio', trx).select('*')
    }
}

export default ColegioRepository