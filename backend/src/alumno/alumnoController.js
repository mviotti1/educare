import { AlumnoService } from "./alumnoService.js"
export class AlumnoController {
    constructor({
        alumnoService = new AlumnoService() 
    } = {}) {
        this.alumnoService = alumnoService;
    }

    obtenerTodos = async (req, res, _next) => {
        const resultado = await this.alumnoService.obtenerTodos()
        res.status(200).json({ status: "success", ...resultado })
    }
}