/*
 * Acceso a datos de pago. Solo queries: la logica de negocio (que monto, que
 * descuento, validar que las lineas sumen el total) es del service.
 *
 * Tres tablas (DDL en database/migrations/001_initial.sql):
 *   pago                -> la cabecera
 *   forma_de_pago       -> una fila por linea de pago (RF: v5, el comprobante
 *                          es por linea, no por pago)
 *   comprobante_alumno  -> fecha, monto, tipo_archivo (mimetype) y la RUTA
 *                          RELATIVA del archivo en el filesystem
 *
 * El archivo en si NO pasa por aca: multer ya lo escribio en
 * <base>/AAAA/MM/<uuid>.<ext> y lo unico que viaja a la base es
 * 'AAAA/MM/<uuid>.<ext>' (ver config/multer.js, rutaRelativaComprobante).
 */

import db from '../../database/knex.js'

// (trx ?? db) para poder usar cualquier metodo suelto o dentro de una
// transaccion sin duplicar codigo.
const tabla = (nombre, trx) => (trx ?? db)(nombre)

// knex sobre mssql resuelve .returning() con OUTPUT INSERTED. Segun la
// version devuelve [{ id: 1 }] o [1]; esto normaliza las dos formas.
const idDevuelto = (filas, columna) => {
    const fila = filas?.[0]
    return typeof fila === 'object' && fila !== null ? fila[columna] : fila
}

export class PagoRepository {

    /*
     * ck_forma_pago_coherente obliga a que las lineas 'efectivo' y
     * 'transferencia' tengan SI O SI un id_comprobante_alumno. O sea que
     * tambien los pagos en efectivo necesitan su fila de comprobante.
     *
     * @param {{fecha: string, monto: number, tipoArchivo: string, comprobante: string}} datos
     *        comprobante = ruta relativa, ej '2026/12/3f2a....pdf'
     *        tipoArchivo = mimetype, ej 'application/pdf' (VARCHAR(50))
     */
    insertarComprobanteAlumno = async ({ fecha, monto, tipoArchivo, comprobante }, trx) => {
        const filas = await tabla('comprobante_alumno', trx)
            .insert({
                fecha: fecha,
                monto: monto,
                tipo_archivo: tipoArchivo,
                comprobante: comprobante,
            })
            .returning('id_comprobante_alumno')
        return idDevuelto(filas, 'id_comprobante_alumno')
    }

    /*
     * Cabecera del pago. Los campos de anulacion no se tocan aca: un pago
     * nace sin anular (ck_pago_anulacion exige los tres NULL o los tres
     * cargados).
     */
    insertarPago = async ({
        idAlumno,
        idUsuario,
        idTipoDescuento = null,
        descuentoAplicado = 0,
        fechaPago,
        montoTotal,
    }, trx) => {
        const filas = await tabla('pago', trx)
            .insert({
                id_alumno: idAlumno,
                id_usuario: idUsuario,
                id_tipo_descuento: idTipoDescuento,
                descuento_aplicado: descuentoAplicado,
                fecha_pago: fechaPago,
                monto_total: montoTotal,
            })
            .returning('id_pago')
        return idDevuelto(filas, 'id_pago')
    }

    /*
     * Una linea de pago. Las combinaciones validas las fija
     * ck_forma_pago_coherente:
     *   efectivo | transferencia -> idComprobanteAlumno NOT NULL, montoPagado > 0,
     *                               idSaldo NULL, minutosAbsorbidos NULL
     *   clase_pasada            -> idSaldo NOT NULL, minutosAbsorbidos > 0,
     *                               idComprobanteAlumno NULL, montoPagado = 0
     * Si el service manda otra cosa, la base lo rechaza.
     */
    insertarFormaDePago = async ({
        idPago,
        idSaldo = null,
        idComprobanteAlumno = null,
        tipoPago,
        minutosAbsorbidos = null,
        montoPagado,
    }, trx) => {
        const filas = await tabla('forma_de_pago', trx)
            .insert({
                id_pago: idPago,
                id_saldo: idSaldo,
                id_comprobante_alumno: idComprobanteAlumno,
                tipo_pago: tipoPago,
                minutos_absorbidos: minutosAbsorbidos,
                monto_pagado: montoPagado,
            })
            .returning('id_forma_de_pago')
        return idDevuelto(filas, 'id_forma_de_pago')
    }

    /*
     * Punto de entrada del service: comprobante + cabecera + lineas en una
     * sola transaccion. El archivo ya esta en disco antes de llegar aca; si
     * algo de esto falla, el middleware limpiarComprobante lo borra.
     *
     * @param {object} datosPago     lo que espera insertarPago
     * @param {object[]} lineas      lo que espera insertarFormaDePago, sin idPago
     * @param {object|null} comprobante  lo que espera insertarComprobanteAlumno
     */
    crearConComprobante = async (datosPago, lineas, comprobante = null) => {
        return db.transaction(async (trx) => {
            const idComprobanteAlumno = comprobante
                ? await this.insertarComprobanteAlumno(comprobante, trx)
                : null

            const idPago = await this.insertarPago(datosPago, trx)

            const idsFormaDePago = []
            for (const linea of lineas) {
                // clase_pasada no lleva comprobante; el resto lo necesita.
                const idComprobanteLinea = linea.tipoPago === 'clase_pasada'
                    ? null
                    : idComprobanteAlumno

                idsFormaDePago.push(await this.insertarFormaDePago({
                    ...linea,
                    idPago: idPago,
                    idComprobanteAlumno: idComprobanteLinea,
                }, trx))
            }

            return { idPago, idComprobanteAlumno, idsFormaDePago }
        })
    }

    // TODO: filtros (por alumno, por rango de fechas, anulados o no).
    obtenerTodos = async () => {
        const pagos = await db('pago as p')
            .leftJoin('forma_de_pago as fp', 'fp.id_pago', 'p.id_pago')
            .leftJoin('comprobante_alumno as ca', 'ca.id_comprobante_alumno', 'fp.id_comprobante_alumno')
            .select(
                'p.id_pago',
                'p.id_alumno',
                'p.fecha_pago',
                'p.monto_total',
                'p.fecha_anulacion',
                'fp.id_forma_de_pago',
                'fp.tipo_pago',
                'fp.monto_pagado',
                'fp.minutos_absorbidos',
                // Ruta relativa: el frontend no la usa directo, pide el
                // archivo por el endpoint de comprobantes.
                'ca.comprobante',
                'ca.tipo_archivo'
            )
        return pagos
    }

    obtenerPorId = async (idPago) => {
        const pago = await db('pago').where({ id_pago: idPago }).first()
        if (!pago) return null

        const lineas = await db('forma_de_pago as fp')
            .leftJoin('comprobante_alumno as ca', 'ca.id_comprobante_alumno', 'fp.id_comprobante_alumno')
            .where('fp.id_pago', idPago)
            .select('fp.*', 'ca.comprobante', 'ca.tipo_archivo')

        return { ...pago, lineas }
    }

    // Lo necesita el endpoint que sirve el archivo: devuelve la ruta
    // relativa para resolverla contra basePath() sin exponer rutas absolutas.
    obtenerComprobantePorId = async (idComprobanteAlumno) => {
        return db('comprobante_alumno')
            .where({ id_comprobante_alumno: idComprobanteAlumno })
            .first('id_comprobante_alumno', 'fecha', 'monto', 'tipo_archivo', 'comprobante')
    }
}

export default PagoRepository