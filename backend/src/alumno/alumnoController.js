import { AlumnoService } from "./alumnoService.js"

export class AlumnoController {
    constructor({
        alumnoService = new AlumnoService()
    } = {}) {
        this.alumnoService = alumnoService;
    }

    crear = async (req, res, _next) => {
        const alumno = await this.alumnoService.crear(req.body)
        res.status(201).json({ status: "success", data: alumno })
    }

    obtenerTodos = async (req, res, _next) => {
        const resultado = await this.alumnoService.obtenerTodos()
        res.status(200).json({ status: "success", ...resultado })
    }
}