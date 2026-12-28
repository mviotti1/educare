import fs from "node:fs/promises"
import { getLogger } from '../../config/logger.js'

export async function limpiarComprobante(err, req, res, next) {
    const archivos = req.file ? [req.file] : (req.files ?? [])

    for (const archivo of archivos) {
        if (!archivo?.path) continue
        try {
            await fs.unlink(archivo.path)
        } catch (errBorrado) {
            if (errBorrado.code !== 'ENOENT') {
                getLogger().warn(
                    `No se pudo borrar el comprobante huerfano ${archivo.path}: ${errBorrado.message}`
                )
            }
        }
    }

    next(err)
}