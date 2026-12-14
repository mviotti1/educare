export function errorLogger(err, req, res, next) {
    //logear error con piano

    next(err)
}