import { getLogger } from '../../config/logger.js'

export function errorLogger(err, req, res, next) {
    const logger = getLogger()
    logger.error(err.message)
    next(err)
}