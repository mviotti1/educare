/*
 * Instancia unica de knex, para las queries tipicas (CRUD, filtros, joins).

 * Convive con el pool de mssql de db.js, que se sigue usando para lo de bajo nivel:
 * sp_getapplock y las transacciones de RF-08. Son dos pools distintos contra la misma base.
*/

import knexLib from 'knex'
import config from './config/knexfile.js'

const db = knexLib(config)

export default db

export const closeKnex = () => db.destroy()

/*
 * Para que un service pueda abrir una transaccion sin importarse la instancia
 * de knex. El callback recibe el trx y se lo pasa a cada repository que
 * participe: si el callback tira, knex hace rollback de todo.
 */
export const withTransaction = (fn) => db.transaction(fn)