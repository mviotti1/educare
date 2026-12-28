/*
 * reglas de negocio
 *   - que las lineas sumen monto_total - descuento_aplicado
 *   - validar que el id_saldo de las lineas clase_pasada sea del mismo alumno
 *     y tenga minutos disponibles
 *   - descontar los minutos del saldo dentro de la misma transaccion
 *   - auditoria
 */

import { PagoRepository } from "./pagoRepository.js"

export class PagoService {
    constructor({
        pagoRepository = new PagoRepository()
    } = {}) {
        this.pagoRepository = pagoRepository
    }

    crear = async (datos, archivo) => {
        const { lineas, ...cabecera } = datos

        const montoComprobante = lineas
            .filter(linea => linea.tipo_pago !== 'clase_pasada')
            .reduce((total, linea) => total + linea.monto_pagado, 0)

        const comprobante = archivo
            ? {
                fecha: cabecera.fecha_pago,
                monto: montoComprobante,
                tipoArchivo: archivo.mimetype,
                comprobante: archivo.rutaRelativa,
            }
            : null

        return this.pagoRepository.crearConComprobante(
            {
                idAlumno: cabecera.id_alumno,
                idUsuario: cabecera.id_usuario,
                idTipoDescuento: cabecera.id_tipo_descuento ?? null,
                descuentoAplicado: cabecera.descuento_aplicado,
                fechaPago: cabecera.fecha_pago,
                montoTotal: cabecera.monto_total,
            },
            lineas.map(linea => ({
                tipoPago: linea.tipo_pago,
                montoPagado: linea.monto_pagado,
                idSaldo: linea.id_saldo ?? null,
                minutosAbsorbidos: linea.minutos_absorbidos ?? null,
            })),
            comprobante
        )
    }

    obtenerTodos = async () => {
        return this.pagoRepository.obtenerTodos()
    }

    obtenerPorId = async (idPago) => {
        return this.pagoRepository.obtenerPorId(idPago)
    }
}

export default PagoService