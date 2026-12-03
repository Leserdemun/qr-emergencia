'use client';

import { useEffect, useRef } from 'react';
import QRCode from 'qrcode';

// Dibuja el QR en negro con la franja roja "EMERGENCIA · ESCANÉAME"
// abajo, igual que la versión que se imprime.
function dibujar(canvas, url) {
  const qr = QRCode.create(url, { errorCorrectionLevel: 'M' });
  const modulos = qr.modules.size;
  const celda = 12;
  const margen = celda * 4;
  const franja = 80;
  const lado = modulos * celda + margen * 2;

  canvas.width = lado;
  canvas.height = lado + franja;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#000';
  for (let fila = 0; fila < modulos; fila++) {
    for (let col = 0; col < modulos; col++) {
      if (qr.modules.get(fila, col)) {
        ctx.fillRect(margen + col * celda, margen + fila * celda, celda, celda);
      }
    }
  }

  ctx.fillStyle = '#c62828';
  ctx.fillRect(0, lado, canvas.width, franja);
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // el texto se achica hasta que quepa con un poco de margen
  const texto = 'EMERGENCIA · ESCANÉAME';
  let tamano = 34;
  do {
    ctx.font = `bold ${tamano}px system-ui, sans-serif`;
    tamano -= 1;
  } while (ctx.measureText(texto).width > canvas.width * 0.88 && tamano > 10);
  ctx.fillText(texto, canvas.width / 2, lado + franja / 2);
}

export default function DescargarQR({ url, nombreArchivo }) {
  const canvas = useRef(null);

  useEffect(() => {
    if (canvas.current) dibujar(canvas.current, url);
  }, [url]);

  function descargar() {
    const a = document.createElement('a');
    a.download = `${nombreArchivo}.png`;
    a.href = canvas.current.toDataURL('image/png');
    a.click();
  }

  return (
    <div className="qr">
      <canvas ref={canvas} aria-label="Código QR de emergencia" />
      <button type="button" className="btn" onClick={descargar}>Descargar QR (PNG)</button>
    </div>
  );
}
