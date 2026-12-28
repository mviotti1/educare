import multer from "multer"
import fs from "node:fs"
import path from "node:path"
import { randomUUID } from "node:crypto"
import { BadRequestError } from "../src/errors/AppError.js"

const TIPOS_PERMITIDOS = {
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
    'application/pdf': '.pdf',
}

const TAMANO_MAXIMO = 10 * 1024 * 1024

export function basePath() {
    if (process.env.NODE_ENV === 'production') {
        return process.env.UPLOADS_ABSOLUTE_BASE_PATH ?? '/srv/educare/uploads/comprobantes'
    }
    return path.resolve(process.cwd(), 'uploads/comprobantes')
}

export function rutaRelativaComprobante(file) {
    return path.relative(basePath(), file.path).split(path.sep).join('/')
}

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        const hoy = new Date()
        const anio = hoy.getFullYear()
        const mes = String(hoy.getMonth() + 1).padStart(2, '0')
        const dir = path.join(basePath(), String(anio), mes)

        try {
            fs.mkdirSync(dir, { recursive: true })
        } catch (err) {
            return cb(err)
        }
        cb(null, dir)
    },

    filename: function (req, file, cb) {
        cb(null, `${randomUUID()}${TIPOS_PERMITIDOS[file.mimetype]}`)
    },
})

function fileFilter(req, file, cb) {
    if (!TIPOS_PERMITIDOS[file.mimetype]) {
        const permitidos = Object.keys(TIPOS_PERMITIDOS).join(', ')
        return cb(new BadRequestError(
            `Tipo de archivo no permitido: ${file.mimetype}`,
            { permitidos }
        ))
    }
    cb(null, true)
}

export const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: TAMANO_MAXIMO,
        files: 1,
    },
})

export default upload