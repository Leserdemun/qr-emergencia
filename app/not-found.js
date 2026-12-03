import Link from 'next/link';

export default function NoEncontrado() {
  return (
    <main className="login">
      <h1>Página no encontrada</h1>
      <p className="texto-chico"><Link href="/">Ir al inicio</Link></p>
    </main>
  );
}
