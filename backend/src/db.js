import sql from 'mssql';

// La API se conecta SIEMPRE como educare_app con APP_DB_PASSWORD. El login sa queda
// reservado para las tareas de administración (scripts/migrate.js y los backups), que
// arman su propia conexión a partir de este config.
export const config = {
  server: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 1433),
  user: process.env.DB_USER ?? 'educare_app',
  password: process.env.APP_DB_PASSWORD,
  database: process.env.DB_NAME,
  options: {
    encrypt: process.env.DB_ENCRYPT !== 'false',
    trustServerCertificate: process.env.DB_TRUST_SERVER_CERT === 'true',
  },
  pool: { max: 10, min: 0, idleTimeoutMillis: 30000 },
};

let poolPromise = null;

export function getPool() {
  // Guarda explícita: si alguien deja DB_USER=sa en un .env, la API no arranca en vez de
  // quedar corriendo con permisos de sysadmin (src/index.js hace fail-fast).
  if (/^sa$/i.test(config.user)) {
    throw new Error(
      'La API no debe conectarse como sa: usá DB_USER=educare_app y APP_DB_PASSWORD.',
    );
  }
  if (!config.password) {
    throw new Error(`Falta APP_DB_PASSWORD para el usuario ${config.user}.`);
  }
  poolPromise ??= new sql.ConnectionPool(config).connect();
  return poolPromise;
}

export async function closePool() {
  if (!poolPromise) return;
  const pool = await poolPromise.catch(() => null);
  poolPromise = null;
  if (pool) await pool.close();
}

export { sql };