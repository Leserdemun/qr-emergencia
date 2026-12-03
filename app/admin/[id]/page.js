import Link from 'next/link';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import BarraAdmin from '@/components/BarraAdmin';
import BotonConfirmar from '@/components/BotonConfirmar';
import DescargarQR from '@/components/DescargarQR';
import FormularioQR from '@/components/FormularioQR';
import { exigirAdmin } from '@/lib/auth';
import { fechaCorta } from '@/lib/fechas';
import { obtenerQR } from '@/lib/qrs';
import { alternarActivo, borrarQR } from '../acciones';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'QR · Panel' };

async function urlPublica(codigo) {
  if (process.env.PUBLIC_URL) return `${process.env.PUBLIC_URL.replace(/\/$/, '')}/e/${codigo}`;
  const h = await headers();
  const host = h.get('x-forwarded-host') || h.get('host');
  const protocolo = h.get('x-forwarded-proto') || 'https';
  return `${protocolo}://${host}/e/${codigo}`;
}

export default async function DetalleQR({ params, searchParams }) {
  await exigirAdmin();
  const { id } = await params;
  const { aviso } = await searchParams;

  const numero = Number(id);
  const qr = Number.isInteger(numero) && numero > 0 ? await obtenerQR(numero) : null;
  if (!qr) notFound();

  const url = await urlPublica(qr.codigo);
  const archivo = `qr-${qr.datos.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

  return (
    <main className="panel">
      <BarraAdmin titulo={qr.datos.name}>
        <Link href="/admin" className="btn btn-claro btn-chico">← Volver</Link>
      </BarraAdmin>

      {aviso === 'creado' && <p className="aviso-ok">QR creado. Descárgalo abajo para imprimirlo.</p>}
      {aviso === 'guardado' && <p className="aviso-ok">Cambios guardados. El QR impreso no cambia, ya muestra los datos nuevos.</p>}

      <div className="columnas">
        <div>
          <FormularioQR qr={qr} />
        </div>

        <aside>
          <section className="tarjeta">
            <h2>Código QR</h2>
            {qr.activo ? (
              <DescargarQR url={url} nombreArchivo={archivo} />
            ) : (
              <p className="aviso-error">Desactivado: si alguien lo escanea verá que no está disponible.</p>
            )}
            <a className="btn btn-claro" href={url} target="_blank" rel="noopener noreferrer">Ver como al escanear</a>
            <p className="texto-chico">Enlace:</p>
            <div className="enlace">{url}</div>
          </section>

          <section className="tarjeta texto-chico">
            <p><b>Estado:</b> {qr.activo ? 'Activo' : 'Desactivado'}</p>
            <p><b>Escaneos:</b> {qr.escaneos}</p>
            <p><b>Último escaneo:</b> {fechaCorta(qr.ultimo_escaneo)}</p>
            <p><b>Creado:</b> {fechaCorta(qr.creado)}</p>
            <p><b>Modificado:</b> {fechaCorta(qr.actualizado)}</p>

            <form action={alternarActivo}>
              <input type="hidden" name="id" value={qr.id} />
              <input type="hidden" name="activo" value={String(!qr.activo)} />
              <button type="submit" className="btn btn-claro">
                {qr.activo ? 'Desactivar QR' : 'Volver a activar'}
              </button>
            </form>

            <form action={borrarQR}>
              <input type="hidden" name="id" value={qr.id} />
              <BotonConfirmar
                className="btn btn-rojo"
                mensaje={`¿Eliminar el QR de ${qr.datos.name}? Esto no se puede deshacer y el QR impreso dejará de funcionar.`}
              >
                Eliminar QR
              </BotonConfirmar>
            </form>
          </section>
        </aside>
      </div>
    </main>
  );
}
