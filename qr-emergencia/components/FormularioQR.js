'use client';

import { startTransition, useActionState, useState } from 'react';
import { guardarQR } from '@/app/admin/acciones';
import { SANGRES } from '@/lib/validacion';

const CONTACTO_VACIO = { n: '', r: '', p: '' };

export default function FormularioQR({ qr }) {
  const datos = qr?.datos || {};
  const [estado, enviar, enviando] = useActionState(guardarQR, null);
  const [contactos, setContactos] = useState(datos.c?.length ? datos.c : [CONTACTO_VACIO]);

  function cambiarContacto(indice, campo, valor) {
    setContactos((lista) => lista.map((c, i) => (i === indice ? { ...c, [campo]: valor } : c)));
  }

  function quitarContacto(indice) {
    setContactos((lista) => (lista.length > 1 ? lista.filter((_, i) => i !== indice) : [CONTACTO_VACIO]));
  }

  // Enviamos a mano en lugar de usar action={...}: con action React limpia
  // el formulario al terminar y, si hubo un error, se perdería lo escrito.
  function alEnviar(e) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    startTransition(() => enviar(formData));
  }

  return (
    <form onSubmit={alEnviar}>
      {qr && <input type="hidden" name="id" value={qr.id} />}
      <input type="hidden" name="contactos" value={JSON.stringify(contactos)} />

      <section className="tarjeta">
        <h2>Datos de la persona</h2>

        <label htmlFor="name">Nombre completo</label>
        <input id="name" name="name" defaultValue={datos.name} placeholder="Juan Pérez" required maxLength={80} />

        <div className="fila">
          <div>
            <label htmlFor="blood">Tipo de sangre</label>
            <select id="blood" name="blood" defaultValue={datos.blood || ''}>
              <option value="">—</option>
              {SANGRES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="sos">Núm. de emergencias</label>
            <input id="sos" name="sos" defaultValue={datos.sos || '911'} inputMode="tel" maxLength={15} />
          </div>
        </div>

        <label htmlFor="allergies">Alergias</label>
        <input id="allergies" name="allergies" defaultValue={datos.allergies} placeholder="Penicilina, ninguna…" maxLength={150} />

        <label htmlFor="medical">Condiciones médicas / medicamentos</label>
        <input id="medical" name="medical" defaultValue={datos.medical} placeholder="Diabetes, asma…" maxLength={200} />

        <label htmlFor="insurance">Seguro médico / póliza</label>
        <input id="insurance" name="insurance" defaultValue={datos.insurance} placeholder="Aseguradora y número de póliza" maxLength={120} />

        <label htmlFor="notes">Notas para quien ayude</label>
        <textarea id="notes" name="notes" defaultValue={datos.notes} placeholder="No retirar el casco. Moto Honda roja, placas ABC-123." maxLength={300} />
      </section>

      <section className="tarjeta">
        <h2>Contactos de emergencia</h2>
        <p className="ayuda">
          Número con código de país. En México: <b>5215512345678</b> (52 + 1 + 10 dígitos).
        </p>

        {contactos.map((c, i) => (
          <div className="contacto" key={i}>
            <button type="button" className="quitar" aria-label="Quitar contacto" onClick={() => quitarContacto(i)}>×</button>
            <div className="fila">
              <div>
                <label htmlFor={`cn${i}`}>Nombre</label>
                <input id={`cn${i}`} value={c.n} onChange={(e) => cambiarContacto(i, 'n', e.target.value)} placeholder="Mamá" maxLength={40} />
              </div>
              <div>
                <label htmlFor={`cr${i}`}>Parentesco</label>
                <input id={`cr${i}`} value={c.r} onChange={(e) => cambiarContacto(i, 'r', e.target.value)} placeholder="Madre" maxLength={30} />
              </div>
            </div>
            <label htmlFor={`cp${i}`}>Teléfono</label>
            <input id={`cp${i}`} value={c.p} onChange={(e) => cambiarContacto(i, 'p', e.target.value)} inputMode="tel" placeholder="5215512345678" maxLength={20} />
          </div>
        ))}

        {contactos.length < 5 && (
          <button type="button" className="btn btn-claro" onClick={() => setContactos((l) => [...l, CONTACTO_VACIO])}>
            + Agregar contacto
          </button>
        )}
      </section>

      {estado?.error && <p className="aviso-error">{estado.error}</p>}

      <button type="submit" className="btn btn-rojo" disabled={enviando}>
        {enviando ? 'Guardando…' : qr ? 'Guardar cambios' : 'Crear QR'}
      </button>
    </form>
  );
}
