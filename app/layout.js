import './globals.css';

export const metadata = {
  title: 'QR de Emergencia · SalvaTecCorporation',
  description: 'Ficha de emergencia para motociclistas'
};

export const viewport = {
  width: 'device-width',
  initialScale: 1
};

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
