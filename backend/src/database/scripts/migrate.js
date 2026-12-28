/**
 * Migrador mínimo e idempotente:
 *   1. crea la base si no existe (conectando a master),
 *   2. crea dbo.schema_migrations si no existe,
 *   3. aplica en orden alfabético los .sql de src/database/migrations que falten,
 *      cada uno dentro de una transacción.
 *
 * El CI solo invoca `npm run db:migrate`, así que si más adelante querés
 * Prisma o Knex, se cambia este archivo y el workflow no se toca.
 */

import fs from 'node:fs';
import path from 'node:path';

import sql from 'mssql';

import { config } from '../db.js';

const DB_NAME = process.env.DB_NAME ?? 'educare';
// import.meta.dirname reemplaza a __dirname, que no existe en ESM.
// Este archivo vive en src/database/scripts/, los .sql en src/database/migrations/.
const MIGRATIONS_DIR = path.join(import.meta.dirname, '..', 'migrations');

/*
Las migraciones hacen DDL (CREATE DATABASE, CREATE LOGIN, ALTER ROLE), así que necesitan un
login administrador: es el ÚNICO lugar del proyecto donde se usa sa. La API nunca lo toca,
porque src/database/db.js solo acepta educare_app con APP_DB_PASSWORD.
*/
const ADMIN_USER = process.env.SA_USER ?? 'sa';
const ADMIN_PASSWORD = process.env.MSSQL_SA_PASSWORD;
if (!ADMIN_PASSWORD) {
  throw new Error(
    'Falta MSSQL_SA_PASSWORD: las migraciones necesitan el login administrador de SQL Server.',
  );
}
if (!process.env.APP_DB_PASSWORD) {
  throw new Error(
    'Falta APP_DB_PASSWORD: 002_app_user.sql crea el login educare_app con esa contraseña.',
  );
}

const adminConfig = { ...config, user: ADMIN_USER, password: ADMIN_PASSWORD };

/*
Los .sql están escritos con la sintaxis de variables de sqlcmd ($(VAR)) para poder aplicarlos
también a mano con `sqlcmd -v`. El driver mssql no las sustituye, así que se expanden acá con
las del entorno: sin esto, 002 crearía el login con la contraseña literal "$(APP_DB_PASSWORD)".
Las comillas simples se duplican para que el valor no rompa el literal de SQL.
*/
function expandVars(script) {
  return script.replace(/\$\((\w+)\)/g, (_match, name) => {
    const value = process.env[name];
    if (value === undefined) {
      throw new Error(`La migración usa $(${name}) pero esa variable no está en el entorno.`);
    }
    return value.replaceAll("'", "''");
  });
}

// QUOTENAME no sirve acá porque el nombre entra en un CREATE DATABASE dinámico,
// así que se valida de forma estricta antes de interpolarlo.
if (!/^[A-Za-z_][A-Za-z0-9_]{0,62}$/.test(DB_NAME)) {
  throw new Error(`DB_NAME inválido: ${DB_NAME}`);
}

async function ensureDatabase() {
  const master = await new sql.ConnectionPool({ ...adminConfig, database: 'master' }).connect();
  try {
    await master.request().query(`IF DB_ID('${DB_NAME}') IS NULL CREATE DATABASE [${DB_NAME}];`);
    console.log(`base [${DB_NAME}] lista`);
  } finally {
    await master.close();
  }
}

async function run() {
  await ensureDatabase();

  const pool = await new sql.ConnectionPool({ ...adminConfig, database: DB_NAME }).connect();
  try {
    await pool.request().query(`
      IF OBJECT_ID('dbo.schema_migrations', 'U') IS NULL
        CREATE TABLE dbo.schema_migrations (
          id         NVARCHAR(255) NOT NULL PRIMARY KEY,
          applied_at DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME()
        );
    `);

    const { recordset } = await pool.request().query('SELECT id FROM dbo.schema_migrations');
    const applied = new Set(recordset.map((r) => r.id));

    const files = fs.existsSync(MIGRATIONS_DIR)
      ? fs
          .readdirSync(MIGRATIONS_DIR)
          .filter((f) => f.endsWith('.sql'))
          .sort()
      : [];

    const pending = files.filter((f) => !applied.has(f));
    if (pending.length === 0) {
      console.log('sin migraciones pendientes');
      return;
    }

    for (const file of pending) {
      const script = expandVars(fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8'));
      const tx = new sql.Transaction(pool);
      await tx.begin();
      try {
        // Los .sql se parten por GO porque SQL Server lo trata como separador de
        // lotes y el driver manda cada lote por separado.
        const batches = script
          .split(/^\s*GO\s*$/im)
          .map((b) => b.trim())
          .filter(Boolean);
        for (const batch of batches) {
          await new sql.Request(tx).batch(batch);
        }
        await new sql.Request(tx)
          .input('id', sql.NVarChar(255), file)
          .query('INSERT INTO dbo.schema_migrations (id) VALUES (@id)');
        await tx.commit();
        console.log(`aplicada ${file}`);
      } catch (err) {
        await tx.rollback();
        throw new Error(`falló ${file}: ${err.message}`, { cause: err });
      }
    }
  } finally {
    await pool.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
