import { z } from 'zod';

const texto = (max) => z.string().trim().max(max).optional().transform((v) => v || undefined);

const telefono = z
  .string()
  .transform((v) => v.replace(/[^\d+]/g, ''))
  .pipe(z.string().regex(/^\+?\d{8,15}$/, 'Teléfono inválido: usa de 8 a 15 dígitos con código de país'));

export const SANGRES = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'];

// Mismas claves que usaban los QR de la primera versión, así la pantalla
// de emergencia sirve para los dos.
export const esquemaFicha = z.object({
  name: z.string().trim().min(2, 'Escribe el nombre').max(80),
  blood: z.enum(SANGRES).optional().or(z.literal('').transform(() => undefined)),
  sos: z.string().transform((v) => v.replace(/[^\d+]/g, '') || '911').pipe(z.string().max(15)),
  allergies: texto(150),
  medical: texto(200),
  insurance: texto(120),
  notes: texto(300),
  c: z
    .array(z.object({
      n: z.string().trim().max(40).default(''),
      r: z.string().trim().max(30).default(''),
      p: telefono
    }))
    .min(1, 'Agrega al menos un contacto')
    .max(5, 'Máximo 5 contactos')
});

export function primerError(resultado) {
  const issue = resultado.error.issues[0];
  return issue ? issue.message : 'Datos inválidos';
}
