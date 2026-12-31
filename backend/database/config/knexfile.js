const connection = {
  server: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 1433),
  user: process.env.DB_USER ?? 'educare_app',
  password: process.env.APP_DB_PASSWORD,
  database: process.env.DB_NAME,
  encrypt: process.env.DB_ENCRYPT !== 'false',
  options: {
    trustServerCertificate: process.env.DB_TRUST_SERVER_CERT === 'true',
  },
}

const options = {
  development: {
    client: 'mssql',
    connection,
    pool: { min: 1, max: 5 },
  },
  production: {
    client: 'mssql',
    connection,
    pool: { min: 1, max: 5 },
  },
  test: {
    client: 'mssql',
    connection,
    pool: { min: 1, max: 5 },
  },
}

const environment = process.env.NODE_ENV ?? 'development'
const config = options[environment]

if (!config) {
  throw new Error(`NODE_ENV invalido para knex: ${environment}`)
}

export default config