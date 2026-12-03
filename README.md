# QR de emergencia · SalvaTecCorporation

QR para el casco o la moto. Quien lo escanea ve los datos médicos de la persona
y puede avisar a sus contactos por WhatsApp, SMS o llamada, con la ubicación de
donde se escaneó.

Incluye un panel (`/admin`) para crear, editar, desactivar y eliminar QR, y ver
cuántas veces se escaneó cada uno.

## Cómo funciona

- El QR solo lleva un código corto al azar: `https://tu-sitio/e/k7Hq2xPmAb`.
- Los datos están en la base de datos; si cambian, el QR impreso sigue sirviendo.
- Un QR desactivado o eliminado deja de mostrar los datos.
- Los QR de la primera versión (con `#d=` en el enlace) siguen funcionando.

## Variables de entorno

| Variable | Para qué |
|---|---|
| `DATABASE_URL` | Postgres. Vercel la crea sola al conectar Neon. |
| `ADMIN_USER` | Usuario del panel. |
| `ADMIN_PASSWORD` | Contraseña del panel. Usa una larga. |
| `SESSION_SECRET` | Llave para firmar la sesión, mínimo 32 caracteres. |
| `PUBLIC_URL` | Opcional. Dominio que va en los QR, p. ej. `https://salvatec.mx`. |

Las tablas se crean solas la primera vez que se usa la base.

## Desarrollo

```bash
npm install
cp .env.example .env.local   # y llena los valores
npm run dev
```

## Seguridad

- Sesión en cookie `httpOnly`, `secure` y `sameSite=strict`, firmada con HS256, dura 8 horas.
- 5 intentos fallidos de login desde la misma IP la bloquean 15 minutos.
- Cada acción del panel vuelve a revisar la sesión en el servidor.
- Los datos se validan con zod antes de guardarse.
- Encabezados CSP, HSTS, X-Frame-Options, Referrer-Policy y Permissions-Policy.
- Las fichas y el panel no se indexan en buscadores.
