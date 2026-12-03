import BarraAdmin from '@/components/BarraAdmin';
import FormularioQR from '@/components/FormularioQR';
import { exigirAdmin } from '@/lib/auth';

export const metadata = { title: 'Nuevo QR · Panel' };

export default async function NuevoQR() {
  await exigirAdmin();
  return (
    <main className="panel">
      <BarraAdmin titulo="Nuevo QR" />
      <div className="contenedor" style={{ padding: 0 }}>
        <FormularioQR />
      </div>
    </main>
  );
}
