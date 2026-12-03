(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);

  // Campos del formulario -> clave que se guarda dentro del QR.
  // Las claves son cortas en inglés para que el QR no crezca; no cambiarlas
  // o los QR que ya están impresos dejarán de leerse bien.
  const CAMPOS = {
    nombre: 'name',
    sangre: 'blood',
    numeroEmergencias: 'sos',
    alergias: 'allergies',
    condiciones: 'medical',
    seguro: 'insurance',
    notas: 'notes'
  };

  const PRECISION_BUENA = 20;      // metros
  const TIEMPO_MAXIMO_GPS = 30000; // ms

  const esIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);

  // --- utilidades ---

  function escapar(texto) {
    return String(texto || '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[c]);
  }

  function limpiarTelefono(tel) {
    return (tel || '').replace(/[^\d+]/g, '');
  }

  // base64 "url-safe" que aguanta acentos
  function codificar(obj) {
    const bytes = new TextEncoder().encode(JSON.stringify(obj));
    let binario = '';
    bytes.forEach((b) => { binario += String.fromCharCode(b); });
    return btoa(binario).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function decodificar(texto) {
    let b64 = texto.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  }

  // --- arranque ---

  const coincidencia = location.hash.match(/[#&]d=([^&]+)/);
  if (coincidencia) {
    let datos = null;
    try {
      datos = decodificar(coincidencia[1]);
    } catch (e) {
      alert('Este QR está dañado o incompleto.');
    }
    if (datos) {
      mostrarEmergencia(datos);
      return;
    }
  }
  mostrarFormulario();


  // =====================================================================
  //  Formulario para crear el QR
  // =====================================================================

  function mostrarFormulario() {
    $('crear').hidden = false;

    const guardado = JSON.parse(localStorage.getItem('qrEmergencia') || 'null');
    if (guardado) {
      for (const [id, clave] of Object.entries(CAMPOS)) {
        if (guardado[clave] != null) $(id).value = guardado[clave];
      }
    }

    const contactos = guardado && guardado.c && guardado.c.length ? guardado.c : [{}];
    contactos.forEach(agregarContacto);

    $('agregarContacto').addEventListener('click', () => agregarContacto({}));
    $('generar').addEventListener('click', generarQR);
  }

  function agregarContacto(contacto) {
    const nodo = $('plantillaContacto').content.firstElementChild.cloneNode(true);
    nodo.querySelector('.contacto-nombre').value = contacto.n || '';
    nodo.querySelector('.contacto-relacion').value = contacto.r || '';
    nodo.querySelector('.contacto-telefono').value = contacto.p || '';
    nodo.querySelector('.quitar').addEventListener('click', () => nodo.remove());
    $('listaContactos').appendChild(nodo);
  }

  function leerFormulario() {
    const datos = {};
    for (const [id, clave] of Object.entries(CAMPOS)) {
      const valor = $(id).value.trim();
      if (valor) datos[clave] = valor;
    }

    datos.c = [...document.querySelectorAll('#listaContactos .contacto')]
      .map((nodo) => ({
        n: nodo.querySelector('.contacto-nombre').value.trim(),
        r: nodo.querySelector('.contacto-relacion').value.trim(),
        p: limpiarTelefono(nodo.querySelector('.contacto-telefono').value)
      }))
      .filter((c) => c.p);

    return datos;
  }

  function generarQR() {
    const datos = leerFormulario();
    if (!datos.name) {
      alert('Escribe tu nombre.');
      return;
    }
    if (!datos.c.length) {
      alert('Agrega al menos un contacto con teléfono.');
      return;
    }
    localStorage.setItem('qrEmergencia', JSON.stringify(datos));

    const url = location.origin + location.pathname + '#d=' + codificar(datos);
    const canvas = dibujarQR(url);

    $('qr').replaceChildren(canvas);
    $('enlace').textContent = url;
    $('probar').href = url;
    $('descargar').onclick = () => {
      const a = document.createElement('a');
      a.download = 'qr-emergencia.png';
      a.href = canvas.toDataURL('image/png');
      a.click();
    };

    $('resultado').hidden = false;
    $('resultado').scrollIntoView({ behavior: 'smooth' });
  }

  // QR negro con una franja roja abajo, listo para imprimir
  function dibujarQR(texto) {
    const qr = qrcode(0, 'M');
    qr.addData(texto, 'Byte');
    qr.make();

    const modulos = qr.getModuleCount();
    const celda = 10;
    const margen = celda * 4;
    const franja = 70;
    const lado = modulos * celda + margen * 2;

    const canvas = document.createElement('canvas');
    canvas.width = lado;
    canvas.height = lado + franja;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#000';
    for (let fila = 0; fila < modulos; fila++) {
      for (let col = 0; col < modulos; col++) {
        if (qr.isDark(fila, col)) {
          ctx.fillRect(margen + col * celda, margen + fila * celda, celda, celda);
        }
      }
    }

    ctx.fillStyle = '#c62828';
    ctx.fillRect(0, lado, canvas.width, franja);
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 29px system-ui, sans-serif';
    ctx.fillText('EMERGENCIA · ESCANÉAME', canvas.width / 2, lado + franja / 2);

    return canvas;
  }


  // =====================================================================
  //  Pantalla de emergencia (lo que ve quien escanea)
  // =====================================================================

  function mostrarEmergencia(datos) {
    $('emergencia').hidden = false;
    document.title = 'EMERGENCIA – ' + (datos.name || '');

    const sos = limpiarTelefono(datos.sos) || '911';
    $('llamarEmergencias').href = 'tel:' + sos;
    $('numeroSos').textContent = sos;

    pintarDatosMedicos(datos);

    const ubicacion = rastrearUbicacion(() => pintarContactos(datos, ubicacion.actual()));
    $('referencia').addEventListener('input', () => pintarContactos(datos, ubicacion.actual()));
    $('actualizarUbicacion').addEventListener('click', ubicacion.iniciar);

    pintarContactos(datos, null);
    ubicacion.iniciar();
  }

  function pintarDatosMedicos(datos) {
    const filas = [
      ['Nombre', escapar(datos.name)],
      ['Tipo de sangre', datos.blood ? `<span class="sangre">${escapar(datos.blood)}</span>` : ''],
      ['Alergias', escapar(datos.allergies)],
      ['Seguro médico', escapar(datos.insurance)],
      ['Condiciones / medicamentos', escapar(datos.medical), true],
      ['Notas', escapar(datos.notes), true]
    ];

    $('datosMedicos').innerHTML = filas
      .filter(([, valor]) => valor)
      .map(([etiqueta, valor, ancho]) =>
        `<div${ancho ? ' class="completo"' : ''}><dt>${etiqueta}</dt><dd>${valor}</dd></div>`)
      .join('');
  }

  function enlaceMapa(pos) {
    return `https://www.google.com/maps/search/?api=1&query=${pos.lat},${pos.lng}`;
  }

  function armarMensaje(datos, pos) {
    const hora = new Date().toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' });
    const referencia = $('referencia').value.trim();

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

    if (referencia) lineas.push(`🏁 Referencia: ${referencia}`);
    lineas.push(`🕒 ${hora}`);

    return lineas.join('\n');
  }

  // Los enlaces se rehacen cada vez que mejora la ubicación o cambia la referencia,
  // así el mensaje siempre sale con lo último que tenemos.
  function pintarContactos(datos, pos) {
    const texto = encodeURIComponent(armarMensaje(datos, pos));
    const separador = esIOS ? '&' : '?';
    const contactos = datos.c || [];

    $('contactos').innerHTML = contactos.map((c) => {
      const tel = limpiarTelefono(c.p);
      const relacion = c.r ? `<small>· ${escapar(c.r)}</small>` : '';
      return `
        <div class="tarjeta">
          <div class="nombre-contacto">${escapar(c.n || 'Contacto')} ${relacion}</div>
          <div class="acciones">
            <a class="btn btn-whatsapp" href="https://wa.me/${tel.replace(/^\+/, '')}?text=${texto}" target="_blank">WhatsApp</a>
            <a class="btn btn-sms" href="sms:${tel}${separador}body=${texto}">SMS</a>
            <a class="btn btn-llamar" href="tel:${tel}">Llamar</a>
          </div>
        </div>`;
    }).join('');

    const todos = contactos.map((c) => limpiarTelefono(c.p)).join(',');
    $('smsTodos').href = esIOS
      ? `sms:/open?addresses=${todos}&body=${texto}`
      : `sms:${todos}?body=${texto}`;
    $('smsTodos').hidden = contactos.length < 2;
  }


  // --- ubicación ---

  // La primera lectura casi siempre viene de antenas o wifi y puede fallar
  // por cientos de metros. Seguimos escuchando el GPS un rato y nos quedamos
  // con la lectura más precisa.
  function rastrearUbicacion(alCambiar) {
    let mejor = null;
    let vigilancia = null;
    let limite = null;

    function detener() {
      if (vigilancia !== null) navigator.geolocation.clearWatch(vigilancia);
      clearTimeout(limite);
      vigilancia = null;
      $('actualizarUbicacion').hidden = false;
    }

    function iniciar() {
      detener();
      $('actualizarUbicacion').hidden = true;
      mostrarEstado('', 'Obteniendo ubicación… acepta el permiso si te lo pide.');

      if (!window.isSecureContext) {
        return mostrarError('La ubicación solo funciona si la página abre con https.');
      }
      if (!navigator.geolocation) {
        return mostrarError('Este navegador no permite compartir la ubicación.');
      }

      let recibida = false;

      vigilancia = navigator.geolocation.watchPosition((p) => {
        const precision = Math.round(p.coords.accuracy);
        if (!mejor || !recibida || precision <= mejor.precision) {
          mejor = {
            lat: p.coords.latitude.toFixed(6),
            lng: p.coords.longitude.toFixed(6),
            precision
          };
          alCambiar();
        }
        recibida = true;

        if (mejor.precision <= PRECISION_BUENA) {
          detener();
          mostrarUbicacion(true);
        } else {
          mostrarUbicacion(false);
        }
      }, (err) => {
        if (recibida) return; // ya tenemos algo; un error después no importa
        detener();
        if (err.code === err.PERMISSION_DENIED) {
          mostrarError('Permiso de ubicación denegado. Para activarlo toca el candado junto a la dirección › Permisos › Ubicación › Permitir, y luego “Actualizar ubicación”.');
        } else if (err.code === err.TIMEOUT) {
          mostrarError('El GPS tardó demasiado en responder.');
        } else {
          mostrarError('No se pudo obtener la ubicación.');
        }
      }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 });

      limite = setTimeout(() => {
        detener();
        if (mejor) mostrarUbicacion(true);
        else mostrarError('No se pudo obtener la ubicación.');
      }, TIEMPO_MAXIMO_GPS);
    }

    function mostrarUbicacion(final) {
      const verMapa = `<a href="${enlaceMapa(mejor)}" target="_blank">Ver mapa</a>`;

      if (!final) {
        const avance = Math.max(8, Math.min(100, Math.round(PRECISION_BUENA / mejor.precision * 100)));
        mostrarEstado(mejor.precision <= 100 ? 'ok' : 'aviso',
          `Afinando ubicación… ±${mejor.precision} m. Ya puedes avisar, el mensaje lleva la mejor ubicación hasta ahora.` +
          `<div class="progreso"><span style="width:${avance}%"></span></div>`, true);
      } else if (mejor.precision <= 100) {
        mostrarEstado('ok', `Ubicación lista (±${mejor.precision} m). Se incluirá en el mensaje. ${verMapa}`, true);
      } else {
        mostrarEstado('aviso',
          `Ubicación aproximada (±${mejor.precision} m). Activa el GPS o sal a cielo abierto y toca “Actualizar ubicación”. ` +
          `También puedes escribir abajo una referencia. ${verMapa}`, true);
      }

      // el mapa se carga una vez al principio y otra con la lectura final
      const zoom = mejor.precision <= 50 ? 17 : mejor.precision <= 300 ? 15 : 13;
      const src = `https://maps.google.com/maps?q=${mejor.lat},${mejor.lng}&z=${zoom}&output=embed`;
      const frame = $('mapaFrame');
      if (final || !frame.getAttribute('src')) frame.src = src;
      $('mapa').hidden = false;
    }

    function mostrarError(texto) {
      mostrarEstado('error', texto + ' Puedes avisar igual: escribe abajo dónde están.');
      $('actualizarUbicacion').hidden = false;
      alCambiar();
    }

    function mostrarEstado(tipo, contenido, esHTML) {
      const caja = $('estadoUbicacion');
      caja.className = 'estado-ubicacion' + (tipo ? ' ' + tipo : '');
      if (esHTML) caja.innerHTML = contenido;
      else caja.textContent = contenido;
    }

    return {
      iniciar,
      actual: () => mejor
    };
  }
})();
