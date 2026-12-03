import 'server-only';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { createHash, timingSafeEqual } from 'node:crypto';
import { sql } from './db';
import { COOKIE_SESION, DURACION_SESION, firmarSesion, leerSesion } from './sesion';

const MAX_INTENTOS = 5;
const VENTANA_MINUTOS = 15;

// Compara sin filtrar por tiempo cuántos caracteres coinciden
function iguales(a, b) {
  const ha = createHash('sha256').update(String(a)).digest();
  const hb = createHash('sha256').update(String(b)).digest();
  return timingSafeEqual(ha, hb);
}

async function ipCliente() {
  const h = await headers();
  return (h.get('x-forwarded-for') || '').split(',')[0].trim() || h.get('x-real-ip') || 'desconocida';
}

export async function intentarLogin(usuario, contrasena) {
  const ip = await ipCliente();

  const [{ total }] = await sql(
    `SELECT count(*)::int AS total FROM intentos_login
     WHERE ip = $1 AND fecha > now() - ($2 || ' minutes')::interval`,
    [ip, VENTANA_MINUTOS]
  );
  if (total >= MAX_INTENTOS) {
    return { ok: false, error: `Demasiados intentos. Espera ${VENTANA_MINUTOS} minutos.` };
  }

  const usuarioOk = iguales(usuario, process.env.ADMIN_USER || '');
  const contrasenaOk = iguales(contrasena, process.env.ADMIN_PASSWORD || '');
  if (!process.env.ADMIN_PASSWORD || !usuarioOk || !contrasenaOk) {
    await sql('INSERT INTO intentos_login (ip) VALUES ($1)', [ip]);
    return { ok: false, error: 'Usuario o contraseña incorrectos.' };
  }

  await sql('DELETE FROM intentos_login WHERE ip = $1 OR fecha < now() - interval \'1 day\'', [ip]);

  const token = await firmarSesion(usuario);
  (await cookies()).set(COOKIE_SESION, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge: DURACION_SESION
  });
  return { ok: true };
}

export async function cerrarSesion() {
  (await cookies()).delete(COOKIE_SESION);
}

// Cada página y acción del panel la llama. El middleware ya filtra,
// pero no está de más revisar otra vez del lado del servidor.
export async function exigirAdmin() {
  const token = (await cookies()).get(COOKIE_SESION)?.value;
  const sesion = await leerSesion(token);
  if (!sesion) redirect('/admin/login');
  return sesion;
}
