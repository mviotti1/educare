import db from '../../database/knex.js'
import { tabla, idDevuelto } from '../../database/helpers.js'

export class AlumnoRepository {
    insertar = async ({
        idColegio,
        idTipoEducacion,
        nombre,
        apellido,
        curso = null,
        idCud = null,
        idPsicopedagogia = null,
        idFonoaudiologia = null,
        idPsicologia = null,
        idTerapiaOcupacional = null,
    }, trx) => {
        const filas = await tabla('alumno', trx)
            .insert({
                id_colegio: idColegio,
                id_cud: idCud,
                id_psicopedagogia: idPsicopedagogia,
                id_fonoaudiologia: idFonoaudiologia,
                id_psicologia: idPsicologia,
                id_terapia_ocupacional: idTerapiaOcupacional,
                id_tipo_educacion: idTipoEducacion,
                curso: curso,
                nombre: nombre,
                apellido: apellido,
            })
            .returning('id_alumno')
        return idDevuelto(filas, 'id_alumno')
    }

    obtenerPorId = async (idAlumno, trx) => {
        return tabla('alumno', trx)
            .where({ id_alumno: idAlumno })
            .first('*')
    }

    // TODO: filtros de GET /alumnos (nombre, apellido, activo, id_colegio,
    // id_tipo_educacion, curso) cuando toque ese caso de uso.
    obtenerTodos = async () => {
        const alumnos = await db('alumno').select('*')
        return alumnos
    }
}

export default AlumnoRepository