import sql from 'mssql'
import { ServerError } from './../errors/AppError.js'

const dbSettings = {
  user: process.env.DB_USER ?? 'educare_app',
  password: process.env.APP_DB_PASSWORD,
  server: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 1433),
  database: process.env.DB_NAME,
  options: {
    encrypt: process.env.DB_ENCRYPT !== 'false',
    trustServerCertificate: process.env.DB_TRUST_SERVER_CERT === 'true',
  },
  pool: { max: 8, min: 1, idleTimeoutMillis: 120000 }
}

export const getConnection = async () => {
  try {
    const pool = await sql.ConnectionPool(dbSettings).connect()
    return pool
  }
  catch (err) {
    throw new ServerError(err.message)
  }
}
