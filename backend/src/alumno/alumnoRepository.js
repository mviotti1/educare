import db from '../../database/knex.js'
export class AlumnoRepository {
    obtenerTodos = async () => {
        const alumnos = await db('alumno').select('*')
        return alumnos
    }
}