import { pino } from "pino"

export function getLogger(username) {
    const transport = pino.transport({
        targets: [
            {
                target: 'pino/file',
                options: {destination: './../../logs/output.log', mkdir: true}
            },
            {
                target: 'pino-pretty',
                options: {destination: process.stdout.fd}
            }
        ]
    })
    const logger = pino({
        level: process.env.PINO_LOG_LEVEL || 'info',
        redact: {
            paths: ['password'],
            remove: true
        }
    }, transport)


    if (username) {
        const userLogger = logger.child({username: username})
        return userLogger
    }
    
    return logger
}