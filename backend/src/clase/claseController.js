// TODO: borrar este stub al descomentar el controller real de abajo
export class ClaseController {}

/*import { ClaseService } from "./../clase/claseService.js";
import { leerPaginacion } from "./paginacion.js";

export class ClaseController {
    constructor({
        claseService = new ClaseService() 
    } = {}) {
        this.claseService = claseService;
    }
    crear = (req, res, _next) => {
        return this.claseService.crear(req.body)
            .then(claseCreada =>
                res.status(201).json({ status: "success", data: claseCreada })
            )
    }

    obtenerTodos = (req, res, _next) => {
        const { page, limit } = leerPaginacion(req.query)
        return this.claseService.obtenerTodos(page, limit)
            .then(resultado =>
                res.status(200).json({ status: "success", ...resultado })
            )
    }
}*/