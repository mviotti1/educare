import { tabla, idDevuelto } from '../../database/helpers.js'
import { definicionDe } from './profesional.js'

export class ProfesionalRepository {

    insertar = async (tipo, { nombre, telefono = null }, trx) => {
        const { tabla: nombreTabla, pk } = definicionDe(tipo)
        const filas = await tabla(nombreTabla, trx)
            .insert({ nombre: nombre, telefono: telefono })
            .returning(pk)
        return idDevuelto(filas, pk)
    }

    obtenerPorId = async (tipo, id, trx) => {
        const { tabla: nombreTabla, pk } = definicionDe(tipo)
        return tabla(nombreTabla, trx)
            .where({ [pk]: id })
            .first(pk, 'nombre', 'telefono')
    }

    obtenerTodos = async (tipo, trx) => {
        const { tabla: nombreTabla } = definicionDe(tipo)
        return tabla(nombreTabla, trx).select('*')
    }
}

export default ProfesionalRepository
