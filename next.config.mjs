const csp = [
  "default-src 'self'",
  // Next.js mete scripts en línea para hidratar la página
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "frame-src https://maps.google.com https://www.google.com",
  "frame-ancestors 'none'",
  "form-action 'self'",
  "base-uri 'self'",
  "object-src 'none'"
].join('; ');

const encabezados = [
  { key: 'Content-Security-Policy', value: csp },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'no-referrer' },
  { key: 'Permissions-Policy', value: 'geolocation=(self), camera=(), microphone=(), payment=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' }
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  // Los QR de la primera versión apuntaban a /qr-emergencia/#d=...
  // El navegador conserva el #d=... al redirigir, y la página de inicio lo lee.
  async redirects() {
    return [
      { source: '/qr-emergencia', destination: '/', permanent: true },
      { source: '/qr-emergencia/:resto*', destination: '/', permanent: true }
    ];
  },
  async headers() {
    return [
      { source: '/:path*', headers: encabezados },
      // ni el panel ni las fichas deben aparecer en Google
      { source: '/(admin|e)/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] }
    ];
  }
};

export default nextConfig;
