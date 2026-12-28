import { pino } from "pino"
import path from "node:path"

const enProduccion = process.env.NODE_ENV === 'production'

const opciones = {
    level: process.env.PINO_LOG_LEVEL || 'info',
    redact: {
        paths: ['password'],
        remove: true
    }
}

/*
 * En dev: archivo + consola legible.
 *
 * En produccion NO se usa transport, se escribe a stdout pelado y los junta
 * el driver json-file de docker (la rotacion ya esta en compose.yaml). Los
 * dos targets de dev revientan adentro del contenedor:
 *   - pino-pretty es devDependency y la imagen corre npm ci --omit=dev,
 *     asi que pino no puede resolver el target y tira al arrancar.
 *   - el target de archivo escribia en './../logs/output.log', que con
 *     cwd=/app apunta a /logs: el usuario node (uid 1000) no puede crearlo,
 *     el mkdir falla y el ThreadStream emite un 'error' sin handler que mata
 *     al proceso.
 */
function construirTransport() {
    return pino.transport({
        targets: [
            {
                target: 'pino/file',
                options: {
                    // Resuelto desde config/, no desde el cwd: './../logs'
                    // apuntaba a un lugar distinto segun desde donde se
                    // lanzara node.
                    destination: path.join(import.meta.dirname, '..', 'logs', 'output.log'),
                    mkdir: true
                }
            },
            {
                target: 'pino-pretty',
                options: { destination: process.stdout.fd }
            }
        ]
    })
}

/*
 * Una sola instancia para todo el proceso: cada pino.transport() levanta un
 * worker thread, y getLogger() se llama por request (ver errorLogger).
 */
const logger = enProduccion
    ? pino(opciones)
    : pino(opciones, construirTransport())

export function getLogger(username) {
    if (username) {
        return logger.child({ username: username })
    }
    return logger
}
