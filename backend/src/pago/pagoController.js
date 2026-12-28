import { PagoService } from "./pagoService.js"
import { BadRequestError, NotFoundError } from "../errors/AppError.js"
import { rutaRelativaComprobante } from "../../config/multer.js"

export class PagoController {
    constructor({
        pagoService = new PagoService() 
    } = {}) {
        this.pagoService = pagoService;
    }

    crear = async (req, res, _next) => {
        if (!req.file) {
            throw new BadRequestError("Falta el comprobante del pago")
        }

        const archivo = {
            // Lo unico que se guarda en la base: 'AAAA/MM/<uuid>.<ext>'.
            rutaRelativa: rutaRelativaComprobante(req.file),
            mimetype: req.file.mimetype,
            tamano: req.file.size,
        }

        const resultado = await this.pagoService.crear(req.body, archivo)
        res.status(201).json({ status: "success", ...resultado })
    }

    obtenerTodos = async (req, res, _next) => {
        const pagos = await this.pagoService.obtenerTodos()
        res.status(200).json({ status: "success", data: pagos })
    }

    obtenerPorId = async (req, res, _next) => {
        const pago = await this.pagoService.obtenerPorId(Number(req.params.id))
        if (!pago) {
            throw new NotFoundError(`No existe el pago ${req.params.id}`)
        }
        res.status(200).json({ status: "success", data: pago })
    }
}