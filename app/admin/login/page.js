'use client';

import { startTransition, useActionState } from 'react';
import { login } from '../acciones';

export default function Login() {
  const [estado, enviar, enviando] = useActionState(login, null);

  // con action={...} React vacía el formulario al terminar; así el usuario
  // no tiene que volver a escribir su nombre si se equivocó de contraseña
  function alEnviar(e) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    startTransition(() => enviar(formData));
  }

  return (
    <main className="login">
      <p className="marca">SALVATECCORPORATION</p>
      <h1>Panel de administración</h1>

      <form onSubmit={alEnviar} className="tarjeta">
        <label htmlFor="usuario">Usuario</label>
        <input id="usuario" name="usuario" autoComplete="username" required />

        <label htmlFor="contrasena">Contraseña</label>
        <input id="contrasena" name="contrasena" type="password" autoComplete="current-password" required />

        {estado?.error && <p className="aviso-error">{estado.error}</p>}

        <button type="submit" className="btn btn-rojo" disabled={enviando}>
          {enviando ? 'Entrando…' : 'Entrar'}
        </button>
      </form>
    </main>
  );
}
