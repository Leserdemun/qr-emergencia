'use client';

import { useEffect, useState } from 'react';
import Emergencia from '@/components/Emergencia';

// Los QR de la primera versión traían los datos en el enlace (#d=...).
// Siguen funcionando aquí para no tener que reimprimir los que ya existen.
function leerQRViejo() {
  const coincidencia = window.location.hash.match(/[#&]d=([^&]+)/);
  if (!coincidencia) return null;
  try {
    let b64 = coincidencia[1].replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const datos = JSON.parse(new TextDecoder().decode(bytes));
    return datos && datos.name ? datos : null;
  } catch {
    return null;
  }
}

export default function Inicio() {
  const [datos, setDatos] = useState(undefined);

  useEffect(() => {
    setDatos(leerQRViejo());
  }, []);

  if (datos === undefined) return null;
  if (datos) return <Emergencia datos={datos} />;

  return (
    <main className="login">
      <p className="marca">SALVATECCORPORATION</p>
      <h1>QR de emergencia para motociclistas</h1>
      <p className="texto-chico">
        Si alguien escanea tu QR después de un accidente, ve tus datos médicos y puede avisar a tu
        familia con tu ubicación en un toque.
      </p>
    </main>
  );
}
