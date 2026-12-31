import db from './knex.js'

// (trx ?? db) para poder usar cualquier metodo suelto o dentro de una
// transaccion sin duplicar codigo.
export const tabla = (nombre, trx) => (trx ?? db)(nombre)

// knex sobre mssql resuelve .returning() con OUTPUT INSERTED. Segun la
// version devuelve [{ id: 1 }] o [1]; esto normaliza las dos formas.
export const idDevuelto = (filas, columna) => {
    const fila = filas?.[0]
    return typeof fila === 'object' && fila !== null ? fila[columna] : fila
}