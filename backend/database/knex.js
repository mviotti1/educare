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