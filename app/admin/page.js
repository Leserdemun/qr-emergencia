import Link from 'next/link';
import BarraAdmin from '@/components/BarraAdmin';
import { exigirAdmin } from '@/lib/auth';
import { fechaCorta } from '@/lib/fechas';
import { listarQRs } from '@/lib/qrs';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Panel · QR de emergencia' };

export default async function Panel({ searchParams }) {
  await exigirAdmin();
  const { q = '', eliminado } = await searchParams;
  const qrs = await listarQRs(String(q));

  const activos = qrs.filter((qr) => qr.activo).length;

  return (
    <main className="panel">
      <BarraAdmin titulo="QR generados">
        <Link href="/admin/nuevo" className="btn btn-rojo btn-chico">+ Nuevo QR</Link>
      </BarraAdmin>

      {eliminado && <p className="aviso-ok">El QR se eliminó.</p>}

      <form className="buscador" role="search">
        <input name="q" defaultValue={q} placeholder="Buscar por nombre, teléfono o código" aria-label="Buscar" />
        <button type="submit" className="btn btn-claro btn-chico">Buscar</button>
      </form>

      <p className="texto-chico">
        {qrs.length} en total · {activos} activos
        {q && <> · <Link href="/admin">quitar búsqueda</Link></>}
      </p>

      {qrs.length === 0 ? (
        <div className="tarjeta vacio">
          {q ? 'No hay resultados.' : 'Todavía no has creado ningún QR.'}
        </div>
      ) : (
        <div className="tabla-caja">
          <table className="tabla">
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Estado</th>
                <th>Escaneos</th>
                <th>Último escaneo</th>
                <th>Creado</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {qrs.map((qr) => (
                <tr key={qr.id}>
                  <td>
                    <strong>{qr.datos.name}</strong>
                    <div className="texto-chico">{qr.codigo}</div>
                  </td>
                  <td>
                    <span className={`etiqueta ${qr.activo ? 'activo' : 'inactivo'}`}>
                      {qr.activo ? 'Activo' : 'Desactivado'}
                    </span>
                  </td>
                  <td>{qr.escaneos}</td>
                  <td>{fechaCorta(qr.ultimo_escaneo)}</td>
                  <td>{fechaCorta(qr.creado)}</td>
                  <td><Link href={`/admin/${qr.id}`}>Abrir</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
