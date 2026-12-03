import { SignJWT, jwtVerify } from 'jose';

// Este archivo también lo usa el middleware, que corre en el "edge":
// aquí solo puede haber cosas que funcionen ahí (nada de pg ni node:crypto).

export const COOKIE_SESION = 'sesion_admin';
export const DURACION_SESION = 60 * 60 * 8; // 8 horas

function llave() {
  const secreto = process.env.SESSION_SECRET || '';
  if (secreto.length < 32) {
    throw new Error('SESSION_SECRET debe tener al menos 32 caracteres');
  }
  return new TextEncoder().encode(secreto);
}

export async function firmarSesion(usuario) {
  return new SignJWT({ rol: 'admin' })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(usuario)
    .setIssuedAt()
    .setExpirationTime(`${DURACION_SESION}s`)
    .sign(llave());
}

export async function leerSesion(token) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, llave(), { algorithms: ['HS256'] });
    return payload.rol === 'admin' ? payload : null;
  } catch {
    return null;
  }
}
