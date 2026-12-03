import Emergencia from '@/components/Emergencia';
import { registrarEscaneo } from '@/lib/qrs';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'EMERGENCIA',
  robots: { index: false, follow: false }
};

export default async function PaginaEmergencia({ params }) {
  const { codigo } = await params;

  const datos = /^[A-Za-z0-9]{6,20}$/.test(codigo) ? await registrarEscaneo(codigo) : null;

  if (!datos) {
    return (
      <main className="login">
        <h1>QR no disponible</h1>
        <p className="texto-chico">
          Este código no existe o fue desactivado por su dueño.
          Si estás ante una emergencia llama al <a href="tel:911">911</a>.
        </p>
      </main>
    );
  }

  return <Emergencia datos={datos} />;
}
