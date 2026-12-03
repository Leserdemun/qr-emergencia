# QR de emergencia

Página para crear un QR que se pega en el casco o la moto. Quien lo escanea
ve los datos médicos de la persona y puede avisar a sus contactos por
WhatsApp, SMS o llamada, con la ubicación de donde se escaneó.

No usa servidor ni base de datos: los datos van dentro del propio QR.

## Archivos

- `index.html` – estructura de las dos pantallas (crear QR y emergencia)
- `css/estilos.css` – estilos
- `js/app.js` – lógica: formulario, generación del QR, ubicación y mensajes
- `js/qrcode.js` – librería para generar el QR (Kazuhiko Arase, licencia MIT)

## Publicar

Es un sitio estático. En Vercel basta con importar el repositorio
(Framework: Other). Tiene que abrirse con https para que funcione la ubicación.

Hecho por SalvaTecCorporation.
