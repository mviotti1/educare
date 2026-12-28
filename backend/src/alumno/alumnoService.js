//import { Alumno } from "./alumno.js"
import { AlumnoRepository } from "./alumnoRepository.js";

export class AlumnoService {
    constructor({
        alumnoRepository = new AlumnoRepository(),
    } = {}) {
        this.alumnoRepository = alumnoRepository;
    }

    obtenerTodos = async () => {
        return await this.alumnoRepository.obtenerTodos()
    }
}