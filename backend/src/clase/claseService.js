/*import { Clase } from "./clase.js"
import { ClaseRepository } from "./claseRepository";

export class ClaseService {
    constructor({
        claseRepository = new ClaseRepository(),
    } = {}) {
        this.claseRepository = claseRepository;
    }

    crear(datosClase) {
        return 1
    }

    validarColectivo(clase) {
        return 1
    }

    obtenerTodos(page, limit){
        return this.colectivoRepository.obtenerTodosPaginado(page, limit)
            .then(({ documentos, ...paginacion })=>({
                data: documentos.map(c=>this.toDTO(c)),
                ...paginacion
            }))
    }

    toDTO(colectivo){
        return {
            _id: colectivo._id,
            nombre: colectivo.nombre,
            descripcion: colectivo.descripcion,
            ubicacion: colectivo.ubicacion ? {
                idLocalidad: colectivo.ubicacion.idLocalidad,
                direccion: colectivo.ubicacion.direccion,
            } : colectivo.ubicacion,
            tipo: colectivo.tipo,
        };
    }
}*/