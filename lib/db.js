import 'server-only';
import { Pool } from 'pg';

// En desarrollo Next recarga los módulos; guardamos el pool en global
// para no abrir conexiones nuevas en cada cambio.
const globalDb = globalThis;

function crearPool() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('Falta la variable DATABASE_URL');

  const local = /localhost|127\.0\.0\.1/.test(url);
  return new Pool({
    connectionString: url,
    ssl: local ? false : { rejectUnauthorized: false },
    max: 5
  });
}

function pool() {
  if (!globalDb._qrPool) globalDb._qrPool = crearPool();
  return globalDb._qrPool;
}

const ESQUEMA = `
  CREATE TABLE IF NOT EXISTS qrs (
    id            SERIAL PRIMARY KEY,
    codigo        TEXT UNIQUE NOT NULL,
    datos         JSONB NOT NULL,
    activo        BOOLEAN NOT NULL DEFAULT TRUE,
    escaneos      INTEGER NOT NULL DEFAULT 0,
    ultimo_escaneo TIMESTAMPTZ,
    creado        TIMESTAMPTZ NOT NULL DEFAULT now(),
    actualizado   TIMESTAMPTZ NOT NULL DEFAULT now()
  );

  CREATE TABLE IF NOT EXISTS intentos_login (
    ip    TEXT NOT NULL,
    fecha TIMESTAMPTZ NOT NULL DEFAULT now()
  );
  CREATE INDEX IF NOT EXISTS intentos_login_ip ON intentos_login (ip, fecha);
`;

// Crea las tablas la primera vez que se usa la base. Así no hay que
// correr ningún script a mano después de conectar Neon.
async function prepararEsquema() {
  if (!globalDb._qrEsquema) {
    globalDb._qrEsquema = pool().query(ESQUEMA).catch((err) => {
      globalDb._qrEsquema = null;
      throw err;
    });
  }
  return globalDb._qrEsquema;
}

export async function sql(texto, valores = []) {
  await prepararEsquema();
  const { rows } = await pool().query(texto, valores);
  return rows;
}
