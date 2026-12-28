import sql from 'mssql'
import { ServerError } from './../errors/AppError.js'

export const dbSettings = {
  user: process.env.DB_USER ?? 'educare_app',
  password: process.env.APP_DB_PASSWORD,
  server: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 1433),
  database: process.env.DB_NAME,
  options: {
    encrypt: process.env.DB_ENCRYPT !== 'false',
    trustServerCertificate: process.env.DB_TRUST_SERVER_CERT === 'true',
  },
  pool: { max: 3, min: 1, idleTimeoutMillis: 120000 }
}

let actual = null

export const getConnection = async () => {
  if (actual) {
    return actual.promesa
  }

  const pool = new sql.ConnectionPool(dbSettings)
  const entrada = { pool, promesa: null }
  actual = entrada

  const descartar = () => {
    if (actual === entrada) {
      actual = null
    }
  }

  pool.on('error', () => {
    descartar()
    pool.close().catch(() => { })
  })

  entrada.promesa = pool.connect().catch(err => {
    descartar()
    throw new ServerError(err.message)
  })

  return entrada.promesa
}

export const closePool = async () => {
  if (!actual) {
    return
  }
  const entrada = actual
  actual = null
  const pool = await Promise.resolve(entrada.promesa).catch(() => null)
  if (pool) {
    await pool.close()
  }
}