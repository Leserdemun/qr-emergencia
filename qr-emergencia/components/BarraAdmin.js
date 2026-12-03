import Link from 'next/link';
import { logout } from '@/app/admin/acciones';

export default function BarraAdmin({ titulo, children }) {
  return (
    <div className="barra">
      <div>
        <Link href="/admin" className="marca">SALVATECCORPORATION · ADMIN</Link>
        <h1>{titulo}</h1>
      </div>
      <div className="acciones-fila">
        {children}
        <form action={logout}>
          <button type="submit" className="btn btn-claro btn-chico">Cerrar sesión</button>
        </form>
      </div>
    </div>
  );
}
