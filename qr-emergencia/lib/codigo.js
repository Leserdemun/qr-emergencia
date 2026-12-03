import { randomBytes } from 'node:crypto';

const LETRAS = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';

// 10 caracteres al azar (sin 0/O, 1/l/I que se confunden al leerlos).
// Son ~10^17 combinaciones: nadie puede adivinar el código de otra persona.
export function nuevoCodigo(largo = 10) {
  const bytes = randomBytes(largo);
  let codigo = '';
  for (const b of bytes) codigo += LETRAS[b % LETRAS.length];
  return codigo;
}
