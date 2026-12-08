// Punto de entrada: une la red, las reglas, la torre y las vistas

import QRCode from 'qrcode';

import { aplicar, crearPartida, buscarJugador } from './partida/partida.js';
import { abrirSala, unirse, nuevoCodigo, codigoValido } from './red/red.js';
import { crearEscena } from './torre/escena.js';
import { resultado, ESPERA } from './retos/vista.js';
import { COLORES, pintar } from './comun/html.js';
import { montarInicio } from './inicio/inicio.js';
import { montarMonitor } from './monitor/monitor.js';
import { montarJugador } from './jugador/jugador.js';

const DOCE_HORAS = 12 * 3600 * 1000;

// Tiempo para volver tras perder la conexión
const ESPERA_REGRESO = 20 * 1000;

const DURACION_RESULTADO = 3400;

const ACCIONES_JUGADOR = ['elegir', 'responder'];

// Textos que ve el usuario
const TEXTOS = {
  claveMala: 'Esa clave no es válida',
  sinSala: 'No encuentro esa sala. Revisa la clave',
  conectando: 'Conectando con la sala',
  sin3d: 'Este navegador no puede mostrar la torre en 3D. Usa la lista para elegir ficha.',
  salirMonitor: 'Si cierras, la sala se cierra para todos. ¿Cerrar?',
  etiquetaTorre: 'Torre de fichas. Arrastra para girarla',
};

const raiz = document.getElementById('app');

const avisos = document.getElementById('avisos');

const capaResultado = document.getElementById('resultado');

// Almacenamiento: si el navegador lo bloquea, el juego sigue sin guardar
function leer(clave, almacen = localStorage) {
  try {
    return JSON.parse(almacen.getItem(clave));
  } catch {
    return null;
  }
}

function guardar(clave, valor, almacen = localStorage) {
  try {
    almacen.setItem(clave, JSON.stringify(valor));
  } catch {
    // Sin almacenamiento disponible
  }
}

function borrar(clave, almacen = localStorage) {
  try {
    almacen.removeItem(clave);
  } catch {
    // Sin almacenamiento disponible
  }
}

const yo = leer('torre.yo') ?? {
  id: crypto.randomUUID(),
  nombre: '',
  color: COLORES[Math.floor(Math.random() * COLORES.length)],
};

const app = {
  pantalla: 'portada',
  rol: 'jugador',
  codigo: '',
  estado: null,
  red: null,
  conexiones: new Map(),
  regresos: new Map(),
  qr: '',
  desfase: 0,
  vencimiento: null,
  claveTiempo: null,
  inicioTiempo: 0,
  escena: undefined,
  resultadoVisto: undefined,
  esperaResultado: null,
};

function ahora() {
  return Date.now() + app.desfase;
}

function avisar(texto) {
  avisos.textContent = texto;
  clearTimeout(avisar.espera);

  avisar.espera = setTimeout(() => {
    avisos.textContent = '';
  }, 3200);
}

function urlUnirse(codigo) {
  return `${location.origin}${location.pathname}?sala=${codigo}`;
}

function token(nombre) {
  return getComputedStyle(document.documentElement).getPropertyValue(nombre).trim();
}

function colorDe(id) {
  const color = buscarJugador(app.estado, id)?.color;

  return token(`--jugador-${COLORES.includes(color) ? color : 'blanco'}`);
}

// Monitor: es el anfitrión y el único que aplica las reglas

function programarVencimiento() {
  clearTimeout(app.vencimiento);

  const vence = app.estado.reto?.vence;

  if (!vence) {
    return;
  }

  const espera = Math.max(0, vence - Date.now()) + 50;

  app.vencimiento = setTimeout(() => despachar({ tipo: 'vencer' }), espera);
}

// Si no vuelve a tiempo, sale de la partida
function esperarRegreso(id) {
  clearTimeout(app.regresos.get(id));

  app.regresos.set(id, setTimeout(() => {
    app.regresos.delete(id);
    despachar({ tipo: 'retirar', id });
  }, ESPERA_REGRESO));
}

function despachar(accion) {
  const { estado, error } = aplicar(app.estado, accion, Date.now());

  if (error) {
    return error;
  }

  app.estado = estado;

  guardar('torre.monitor', {
    codigo: app.codigo,
    estado,
    guardadoEn: Date.now(),
  });

  app.red?.difundir({
    t: 'estado',
    estado,
    ahora: Date.now(),
  });
  programarVencimiento();
  pintarTodo();

  return null;
}

function alMensajeMonitor(clave, mensaje) {
  if (!mensaje || typeof mensaje !== 'object') {
    return;
  }

  if (mensaje.t === 'hola') {
    const id = String(mensaje.id ?? '').slice(0, 64);

    if (!id) {
      return;
    }

    const error = despachar({
      tipo: 'unir',
      id,
      nombre: mensaje.nombre,
      color: mensaje.color,
    });

    if (error) {
      app.red.enviar(clave, {
        t: 'error',
        texto: error,
        fatal: true,
      });
      return;
    }

    // Solo queda registrada la conexión que sí entró a la partida
    app.conexiones.set(clave, { id });
    clearTimeout(app.regresos.get(id));
    app.regresos.delete(id);

    app.red.enviar(clave, {
      t: 'estado',
      estado: app.estado,
      ahora: Date.now(),
    });
    pintarTodo();
    return;
  }

  const conexion = app.conexiones.get(clave);
  const accion = mensaje.accion;

  if (mensaje.t !== 'accion' || !conexion || !accion) {
    return;
  }

  if (!ACCIONES_JUGADOR.includes(accion.tipo)) {
    return;
  }

  // El id siempre sale de la conexión, nunca del mensaje
  const error = despachar({
    tipo: accion.tipo,
    piso: Number(accion.piso),
    pos: Number(accion.pos),
    respuesta: typeof accion.respuesta === 'string' ? accion.respuesta.slice(0, 8) : null,
    id: conexion.id,
  });

  if (error) {
    app.red.enviar(clave, { t: 'error', texto: error });
  }
}

function alCerrarMonitor(clave) {
  const conexion = app.conexiones.get(clave);

  app.conexiones.delete(clave);

  const sigue = [...app.conexiones.values()].some((otra) => otra.id === conexion?.id);

  if (conexion && !sigue) {
    despachar({ tipo: 'salir', id: conexion.id });

    if (app.estado.fase === 'jugando') {
      esperarRegreso(conexion.id);
    }
  }

  pintarTodo();
}

function generarQr(codigo) {
  const colores = {
    dark: token('--color-fondo'),
    light: token('--color-texto'),
  };

  const opciones = {
    type: 'svg',
    margin: 1,
    color: colores,
  };

  QRCode.toString(urlUnirse(codigo), opciones).then((svg) => {
    app.qr = svg;
    pintarTodo();
  });
}

function crearSala(codigo, estadoGuardado) {
  app.rol = 'monitor';
  app.codigo = codigo;
  app.pantalla = 'sala';
  app.estado = estadoGuardado ?? crearPartida(codigo);

  // Tras recargar nadie está conectado hasta que vuelva a saludar
  for (const jugador of app.estado.jugadores) {
    jugador.conectado = false;

    if (app.estado.fase === 'jugando' && !jugador.fuera) {
      esperarRegreso(jugador.id);
    }
  }

  history.replaceState(null, '', `?monitor=${codigo}`);
  generarQr(codigo);

  app.red = abrirSala(codigo, {
    alAbrir: () => pintarTodo(),
    alError: avisar,
    alMensaje: alMensajeMonitor,
    alCerrar: alCerrarMonitor,
  });

  programarVencimiento();
  pintarTodo();
}

// Clientes: cada celular es un jugador

function entrar(codigo) {
  app.rol = 'jugador';
  app.codigo = codigo;
  app.pantalla = 'sala';
  app.estado = null;

  guardar('torre.sala', { codigo }, sessionStorage);
  history.replaceState(null, '', `?sala=${codigo}`);

  app.red = unirse(codigo, {
    alAbrir: () => {
      app.red.enviar({
        t: 'hola',
        ...yo,
      });
    },

    alEstado: (estadoRed) => {
      if (estadoRed === 'sin-sala') {
        avisar(TEXTOS.sinSala);
      }
    },

    alMensaje: (mensaje) => {
      if (mensaje?.t === 'estado') {
        app.desfase = mensaje.ahora - Date.now();
        app.estado = mensaje.estado;
        pintarTodo();
        return;
      }

      if (mensaje?.t === 'error' && mensaje.fatal) {
        salir();
        app.codigo = codigo;
        app.pantalla = 'perfil';
        pintarTodo();
        avisar(mensaje.texto);
        return;
      }

      if (mensaje?.t === 'error') {
        avisar(mensaje.texto);
      }
    },
  });

  pintarTodo();
}

// El monitor aplica la acción; los clientes la envían
function actuar(accion) {
  if (app.rol !== 'monitor') {
    app.red?.enviar({ t: 'accion', accion });
    return;
  }

  const error = despachar(accion);

  if (error) {
    avisar(error);
  }
}

function salir() {
  app.red?.cerrar();
  clearTimeout(app.vencimiento);

  for (const espera of app.regresos.values()) {
    clearTimeout(espera);
  }

  if (app.rol === 'monitor') {
    borrar('torre.monitor');
  }

  borrar('torre.sala', sessionStorage);
  history.replaceState(null, '', location.pathname);

  app.red = null;
  app.estado = null;
  app.conexiones.clear();
  app.regresos.clear();
  app.qr = '';
  app.pantalla = 'portada';
  app.rol = 'jugador';
  app.resultadoVisto = undefined;
  capaResultado.innerHTML = '';
  pintarTodo();
}

// La torre en 3D vive fuera del HTML de las vistas y se acomoda en su hueco
function acomodarEscena() {
  const hueco = raiz.querySelector('[data-lienzo]');

  if (!hueco) {
    return;
  }

  if (app.escena === undefined) {
    app.escena = crearEscena({
      etiqueta: TEXTOS.etiquetaTorre,
      alTocar: (piso, pos) => actuar({ tipo: 'elegir', piso, pos }),
    });
  }

  if (!app.escena) {
    hueco.innerHTML = `<p class="sin-3d">${TEXTOS.sin3d}</p>`;
    return;
  }

  if (app.escena.elemento.parentElement !== hueco) {
    hueco.append(app.escena.elemento);
  }

  const estado = app.estado;
  const miTurno = app.rol === 'jugador' && estado.fase === 'jugando' && estado.turno === yo.id;

  app.escena.actualizar(estado, {
    seleccionable: miTurno && !estado.reto,
    colorTurno: colorDe(estado.turno),
    girar: estado.fase === 'lobby',
  });
}

// Aviso grande cada vez que se cierra un reto
function mostrarResultado() {
  const ultimo = app.estado.ultimo;

  if (app.resultadoVisto === undefined) {
    app.resultadoVisto = ultimo?.n ?? null;
    return;
  }

  if (!ultimo || ultimo.n === app.resultadoVisto) {
    return;
  }

  app.resultadoVisto = ultimo.n;

  const nombre = buscarJugador(app.estado, ultimo.id)?.nombre ?? '';

  capaResultado.innerHTML = resultado(ultimo, app.estado, nombre);
  clearTimeout(app.esperaResultado);

  const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const espera = reducido ? 0 : ESPERA[ultimo.tipo] ?? 0;

  app.esperaResultado = setTimeout(() => {
    capaResultado.innerHTML = '';
  }, DURACION_RESULTADO + espera);
}

function pintarTodo() {
  if (app.pantalla !== 'sala') {
    montarInicio(raiz, {
      pantalla: app.pantalla,
      codigo: app.codigo,
      yo,
    });
    return;
  }

  if (!app.estado) {
    raiz.dataset.vista = 'espera';
    pintar(raiz, `<main class="inicio"><p class="cuerpo">${TEXTOS.conectando}.</p></main>`);
    return;
  }

  // La barra de tiempo arranca una vez por reto
  const claveTiempo = app.estado.reto?.vence ?? null;

  if (claveTiempo !== app.claveTiempo) {
    app.claveTiempo = claveTiempo;
    app.inicioTiempo = ahora();
  }

  const ctx = {
    estado: app.estado,
    yo,
    qr: app.qr,
    urlUnirse: urlUnirse(app.codigo),
    ahora: app.inicioTiempo,
  };

  // Conserva lo escrito en la respuesta al repintar
  const campo = raiz.querySelector('#respuesta');
  const escrito = campo?.value;
  const enfocado = document.activeElement === campo;

  if (app.rol === 'monitor') {
    montarMonitor(raiz, ctx);
  } else {
    montarJugador(raiz, ctx);
  }

  const nuevo = raiz.querySelector('#respuesta');

  if (nuevo && nuevo !== campo) {
    nuevo.value = escrito ?? '';

    if (enfocado || escrito === undefined) {
      nuevo.focus({ preventScroll: true });
    }
  }

  acomodarEscena();
  mostrarResultado();
}

// Eventos

function alClic(evento) {
  const boton = evento.target.closest('[data-accion]');

  if (!boton || boton.disabled) {
    return;
  }

  const { accion, valor } = boton.dataset;

  if (accion === 'crear') {
    crearSala(nuevoCodigo());
  } else if (accion === 'volver') {
    app.pantalla = 'portada';
    history.replaceState(null, '', location.pathname);
    pintarTodo();
  } else if (accion === 'color') {
    yo.color = valor;
    guardar('torre.yo', yo);
    pintarTodo();
  } else if (accion === 'salir') {
    if (app.rol !== 'monitor' || confirm(TEXTOS.salirMonitor)) {
      salir();
    }
  } else if (accion === 'reto') {
    const retos = app.estado.retos;
    const nuevos = retos.includes(valor) ? retos.filter((tipo) => tipo !== valor) : [...retos, valor];

    actuar({ tipo: 'configurar', retos: nuevos });
  } else if (accion === 'segundos') {
    actuar({ tipo: 'configurar', segundos: Number(valor) });
  } else if (accion === 'responder') {
    actuar({ tipo: 'responder', respuesta: valor });
  } else {
    actuar({ tipo: accion });
  }
}

function alEnviar(evento) {
  const formulario = evento.target.closest('[data-formulario]');

  if (!formulario) {
    return;
  }

  evento.preventDefault();

  const tipo = formulario.dataset.formulario;

  if (tipo === 'unirse') {
    const codigo = formulario.codigo.value.trim().toUpperCase();

    if (!codigoValido(codigo)) {
      avisar(TEXTOS.claveMala);
      return;
    }

    app.codigo = codigo;
    app.pantalla = 'perfil';
    history.replaceState(null, '', `?sala=${codigo}`);
    pintarTodo();
    return;
  }

  if (tipo === 'respuesta') {
    actuar({ tipo: 'responder', respuesta: formulario.respuesta.value.trim() });
    formulario.respuesta.value = '';
    return;
  }

  if (tipo === 'ficha') {
    const [piso, pos] = formulario.ficha.value.split('-').map(Number);

    actuar({ tipo: 'elegir', piso, pos });
    return;
  }

  yo.nombre = formulario.nombre.value.trim();
  guardar('torre.yo', yo);
  entrar(app.codigo);
}

raiz.addEventListener('click', alClic);
raiz.addEventListener('submit', alEnviar);

capaResultado.addEventListener('click', () => {
  capaResultado.innerHTML = '';
});

// Arranque: reanuda el monitor o la sala si se recargó la página

function arrancar() {
  const parametros = new URLSearchParams(location.search);
  const monitor = parametros.get('monitor');
  const sala = (parametros.get('sala') ?? '').toUpperCase();
  const guardado = leer('torre.monitor');
  const sesion = leer('torre.sala', sessionStorage);

  if (monitor && guardado?.codigo === monitor && Date.now() - guardado.guardadoEn < DOCE_HORAS) {
    crearSala(monitor, guardado.estado);
    return;
  }

  if (codigoValido(sala) && sesion?.codigo === sala) {
    entrar(sala);
    return;
  }

  if (codigoValido(sala)) {
    app.codigo = sala;
    app.pantalla = 'perfil';
  }

  pintarTodo();
}

arrancar();

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
