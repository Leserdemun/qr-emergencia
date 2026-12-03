import 'server-only';
import { sql } from './db';
import { nuevoCodigo } from './codigo';

const COLUMNAS = 'id, codigo, datos, activo, escaneos, ultimo_escaneo, creado, actualizado';

export async function listarQRs(busqueda = '') {
  const termino = busqueda.trim();
  if (!termino) {
    return sql(`SELECT ${COLUMNAS} FROM qrs ORDER BY creado DESC`);
  }
  return sql(
    `SELECT ${COLUMNAS} FROM qrs
     WHERE datos->>'name' ILIKE $1 OR codigo = $2 OR datos::text ILIKE $1
     ORDER BY creado DESC`,
    [`%${termino}%`, termino]
  );
}

export async function obtenerQR(id) {
  const [qr] = await sql(`SELECT ${COLUMNAS} FROM qrs WHERE id = $1`, [id]);
  return qr || null;
}

export async function crearQR(datos) {
  // el código es único; si por casualidad choca, probamos con otro
  for (let intento = 0; intento < 5; intento++) {
    const [qr] = await sql(
      `INSERT INTO qrs (codigo, datos) VALUES ($1, $2)
       ON CONFLICT (codigo) DO NOTHING
       RETURNING id`,
      [nuevoCodigo(), datos]
    );
    if (qr) return qr.id;
  }
  throw new Error('No se pudo generar un código único');
}

export async function actualizarQR(id, datos) {
  await sql('UPDATE qrs SET datos = $2, actualizado = now() WHERE id = $1', [id, datos]);
}

export async function cambiarEstadoQR(id, activo) {
  await sql('UPDATE qrs SET activo = $2, actualizado = now() WHERE id = $1', [id, activo]);
}

export async function eliminarQR(id) {
  await sql('DELETE FROM qrs WHERE id = $1', [id]);
}

// Para la página pública: solo devuelve los datos si el QR está activo
// y de paso cuenta el escaneo.
export async function registrarEscaneo(codigo) {
  const [qr] = await sql(
    `UPDATE qrs SET escaneos = escaneos + 1, ultimo_escaneo = now()
     WHERE codigo = $1 AND activo
     RETURNING datos`,
    [codigo]
  );
  return qr ? qr.datos : null;
}
