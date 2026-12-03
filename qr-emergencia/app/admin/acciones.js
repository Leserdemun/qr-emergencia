'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { cerrarSesion, exigirAdmin, intentarLogin } from '@/lib/auth';
import { actualizarQR, cambiarEstadoQR, crearQR, eliminarQR } from '@/lib/qrs';
import { esquemaFicha, primerError } from '@/lib/validacion';

function idValido(valor) {
  const id = Number(valor);
  if (!Number.isInteger(id) || id <= 0) throw new Error('ID inválido');
  return id;
}

function leerFicha(formData) {
  let contactos = [];
  try {
    contactos = JSON.parse(formData.get('contactos') || '[]');
  } catch {
    // si viene mal, la validación de abajo lo rechaza
  }
  return esquemaFicha.safeParse({
    name: formData.get('name') || '',
    blood: formData.get('blood') || '',
    sos: formData.get('sos') || '',
    allergies: formData.get('allergies') || '',
    medical: formData.get('medical') || '',
    insurance: formData.get('insurance') || '',
    notes: formData.get('notes') || '',
    c: Array.isArray(contactos) ? contactos.filter((c) => c && String(c.p || '').trim()) : []
  });
}

export async function login(_estado, formData) {
  const usuario = String(formData.get('usuario') || '');
  const contrasena = String(formData.get('contrasena') || '');
  const resultado = await intentarLogin(usuario, contrasena);
  if (!resultado.ok) return { error: resultado.error };
  redirect('/admin');
}

export async function logout() {
  await cerrarSesion();
  redirect('/admin/login');
}

export async function guardarQR(_estado, formData) {
  await exigirAdmin();

  const resultado = leerFicha(formData);
  if (!resultado.success) return { error: primerError(resultado) };

  const idTexto = formData.get('id');
  if (idTexto) {
    const id = idValido(idTexto);
    await actualizarQR(id, resultado.data);
    revalidatePath('/admin');
    redirect(`/admin/${id}?aviso=guardado`);
  }

  const id = await crearQR(resultado.data);
  revalidatePath('/admin');
  redirect(`/admin/${id}?aviso=creado`);
}

export async function alternarActivo(formData) {
  await exigirAdmin();
  const id = idValido(formData.get('id'));
  await cambiarEstadoQR(id, formData.get('activo') === 'true');
  revalidatePath('/admin');
  revalidatePath(`/admin/${id}`);
}

export async function borrarQR(formData) {
  await exigirAdmin();
  const id = idValido(formData.get('id'));
  await eliminarQR(id);
  revalidatePath('/admin');
  redirect('/admin?eliminado=1');
}
