'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

const PRECISION_BUENA = 20;      // metros
const TIEMPO_MAXIMO_GPS = 30000; // ms

const limpiarTelefono = (tel) => (tel || '').replace(/[^\d+]/g, '');
const enlaceMapa = (pos) => `https://www.google.com/maps/search/?api=1&query=${pos.lat},${pos.lng}`;

function armarMensaje(datos, pos, referencia) {
  const hora = new Date().toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' });
  const lineas = [
    '🚨 ALERTA DE EMERGENCIA 🚨',
    `Alguien escaneó el QR de emergencia de ${datos.name}. Es posible que haya tenido un accidente en moto.`
  ];

  if (pos) {
    lineas.push(`📍 Ubicación: ${enlaceMapa(pos)}`);
    lineas.push(`   Precisión aprox. ${pos.precision} m${pos.precision > 100 ? ' (aproximada)' : ''}`);
  } else {
    lineas.push('📍 Ubicación GPS no disponible: llama a este número para preguntar dónde está.');
  }

  if (referencia.trim()) lineas.push(`🏁 Referencia: ${referencia.trim()}`);
  lineas.push(`🕒 ${hora}`);
  return lineas.join('\n');
}

// La primera lectura casi siempre viene de antenas o wifi y puede fallar
// por cientos de metros. Seguimos escuchando el GPS un rato y nos quedamos
// con la lectura más precisa.
function useUbicacion() {
  const [pos, setPos] = useState(null);
  const [estado, setEstado] = useState({ tipo: 'buscando' });
  const vigilancia = useRef(null);
  const limite = useRef(null);
  const mejor = useRef(null);

  const detener = useCallback(() => {
    if (vigilancia.current !== null) navigator.geolocation.clearWatch(vigilancia.current);
    clearTimeout(limite.current);
    vigilancia.current = null;
  }, []);

  const iniciar = useCallback(() => {
    detener();
    setEstado({ tipo: 'buscando' });

    if (!window.isSecureContext) {
      setEstado({ tipo: 'error', texto: 'La ubicación solo funciona si la página abre con https.' });
      return;
    }
    if (!navigator.geolocation) {
      setEstado({ tipo: 'error', texto: 'Este navegador no permite compartir la ubicación.' });
      return;
    }

    let recibida = false;

    vigilancia.current = navigator.geolocation.watchPosition((p) => {
      const precision = Math.round(p.coords.accuracy);
      if (!mejor.current || !recibida || precision <= mejor.current.precision) {
        mejor.current = {
          lat: p.coords.latitude.toFixed(6),
          lng: p.coords.longitude.toFixed(6),
          precision
        };
        setPos(mejor.current);
      }
      recibida = true;

      if (mejor.current.precision <= PRECISION_BUENA) {
        detener();
        setEstado({ tipo: 'listo' });
      } else {
        setEstado({ tipo: 'afinando' });
      }
    }, (err) => {
      if (recibida) return; // ya tenemos algo; un error después no importa
      detener();
      let texto = 'No se pudo obtener la ubicación.';
      if (err.code === err.PERMISSION_DENIED) {
        texto = 'Permiso de ubicación denegado. Para activarlo toca el candado junto a la dirección › Permisos › Ubicación › Permitir, y luego “Actualizar ubicación”.';
      } else if (err.code === err.TIMEOUT) {
        texto = 'El GPS tardó demasiado en responder.';
      }
      setEstado({ tipo: 'error', texto });
    }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 });

    limite.current = setTimeout(() => {
      detener();
      setEstado(mejor.current ? { tipo: 'listo' } : { tipo: 'error', texto: 'No se pudo obtener la ubicación.' });
    }, TIEMPO_MAXIMO_GPS);
  }, [detener]);

  useEffect(() => {
    iniciar();
    return detener;
  }, [iniciar, detener]);

  return { pos, estado, iniciar };
}

function EstadoUbicacion({ pos, estado }) {
  if (estado.tipo === 'buscando' && !pos) {
    return <div className="estado-ubicacion">Obteniendo ubicación… acepta el permiso si te lo pide.</div>;
  }

  if (estado.tipo === 'error') {
    return (
      <div className="estado-ubicacion error">
        {estado.texto} Puedes avisar igual: escribe abajo dónde están.
      </div>
    );
  }

  const verMapa = <a href={enlaceMapa(pos)} target="_blank" rel="noopener noreferrer">Ver mapa</a>;

  if (estado.tipo === 'afinando' || estado.tipo === 'buscando') {
    const avance = Math.max(8, Math.min(100, Math.round(PRECISION_BUENA / pos.precision * 100)));
    return (
      <div className={`estado-ubicacion ${pos.precision <= 100 ? 'ok' : 'aviso'}`}>
        Afinando ubicación… ±{pos.precision} m. Ya puedes avisar, el mensaje lleva la mejor ubicación hasta ahora.
        <div className="progreso"><span style={{ width: `${avance}%` }} /></div>
      </div>
    );
  }

  if (pos.precision <= 100) {
    return (
      <div className="estado-ubicacion ok">
        Ubicación lista (±{pos.precision} m). Se incluirá en el mensaje. {verMapa}
      </div>
    );
  }

  return (
    <div className="estado-ubicacion aviso">
      Ubicación aproximada (±{pos.precision} m). Activa el GPS o sal a cielo abierto y toca
      “Actualizar ubicación”. También puedes escribir abajo una referencia. {verMapa}
    </div>
  );
}

function Mapa({ pos, final }) {
  // el mapa se carga con la primera lectura y otra vez con la final,
  // no en cada lectura para que no parpadee
  const [src, setSrc] = useState(null);

  useEffect(() => {
    if (!pos) return;
    if (src && !final) return;
    const zoom = pos.precision <= 50 ? 17 : pos.precision <= 300 ? 15 : 13;
    setSrc(`https://maps.google.com/maps?q=${pos.lat},${pos.lng}&z=${zoom}&output=embed`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pos, final]);

  if (!src) return null;
  return (
    <div className="mapa">
      <iframe src={src} title="Mapa de la ubicación" loading="lazy" referrerPolicy="no-referrer" />
    </div>
  );
}

function DatosMedicos({ datos }) {
  const filas = [
    ['Nombre', datos.name],
    ['Tipo de sangre', datos.blood && <span className="sangre">{datos.blood}</span>],
    ['Alergias', datos.allergies],
    ['Seguro médico', datos.insurance],
    ['Condiciones / medicamentos', datos.medical, true],
    ['Notas', datos.notes, true]
  ].filter(([, valor]) => valor);

  return (
    <dl className="datos-medicos">
      {filas.map(([etiqueta, valor, ancho]) => (
        <div key={etiqueta} className={ancho ? 'completo' : undefined}>
          <dt>{etiqueta}</dt>
          <dd>{valor}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function Emergencia({ datos }) {
  const { pos, estado, iniciar } = useUbicacion();
  const [referencia, setReferencia] = useState('');
  const [esIOS, setEsIOS] = useState(false);

  useEffect(() => {
    setEsIOS(/iPad|iPhone|iPod/.test(navigator.userAgent));
    document.title = `EMERGENCIA – ${datos.name || ''}`;
  }, [datos.name]);

  const contactos = datos.c || [];
  const sos = limpiarTelefono(datos.sos) || '911';
  const texto = encodeURIComponent(armarMensaje(datos, pos, referencia));
  const separador = esIOS ? '&' : '?';
  const todos = contactos.map((c) => limpiarTelefono(c.p)).join(',');
  const buscando = estado.tipo === 'buscando' || estado.tipo === 'afinando';

  return (
    <main className="emergencia">
      <header className="encabezado">
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
          <line x1="12" y1="9" x2="12" y2="13" />
          <line x1="12" y1="17" x2="12.01" y2="17" />
        </svg>
        <h1>EMERGENCIA</h1>
        <p>Esta persona pudo haber sufrido un accidente. Avisa a sus contactos con los botones de abajo.</p>
      </header>

      <div className="contenedor">
        <a className="btn btn-rojo btn-icono" href={`tel:${sos}`}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z" />
          </svg>
          <span>Llamar a emergencias ({sos})</span>
        </a>

        <EstadoUbicacion pos={pos} estado={estado} />
        <Mapa pos={pos} final={estado.tipo === 'listo'} />
        {!buscando && (
          <button type="button" className="btn btn-claro" onClick={iniciar}>Actualizar ubicación</button>
        )}

        <label htmlFor="referencia">¿Dónde están? (opcional, ayuda a encontrarlos)</label>
        <input
          id="referencia"
          maxLength={140}
          value={referencia}
          onChange={(e) => setReferencia(e.target.value)}
          placeholder="Ej. Km 23 carretera a Toluca, frente a la gasolinera"
        />

        <h2>Avisar a sus contactos</h2>
        {contactos.map((c, i) => {
          const tel = limpiarTelefono(c.p);
          return (
            <div className="tarjeta" key={i}>
              <div className="nombre-contacto">
                {c.n || 'Contacto'} {c.r && <small>· {c.r}</small>}
              </div>
              <div className="acciones">
                <a className="btn btn-whatsapp" href={`https://wa.me/${tel.replace(/^\+/, '')}?text=${texto}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
                <a className="btn btn-sms" href={`sms:${tel}${separador}body=${texto}`}>SMS</a>
                <a className="btn btn-llamar" href={`tel:${tel}`}>Llamar</a>
              </div>
            </div>
          );
        })}

        {contactos.length > 1 && (
          <a
            className="btn btn-sms"
            href={esIOS ? `sms:/open?addresses=${todos}&body=${texto}` : `sms:${todos}?body=${texto}`}
          >
            Enviar SMS a todos
          </a>
        )}

        <section className="tarjeta">
          <h2>Datos médicos</h2>
          <DatosMedicos datos={datos} />
        </section>

        <section className="tarjeta consejos texto-chico">
          <b>Mientras llega ayuda:</b>
          <ul>
            <li>No le quites el casco ni lo muevas, salvo peligro inmediato (fuego, tráfico).</li>
            <li>Señaliza la zona para evitar otro accidente.</li>
            <li>Revisa si respira y mantén a la persona abrigada y acompañada.</li>
          </ul>
        </section>
      </div>
    </main>
  );
}
