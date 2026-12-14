// Reglas de la partida. Funciones puras: el anfitrión es el único que las aplica.

import { crearTorre, permitidas, puedeSacar, sacar, PISOS } from '../torre/torre.js';
import { sortearReto, resolver, respuestaValida, TIPOS } from '../retos/retos.js';

export const MIN_JUGADORES = 2;

export const MAX_JUGADORES = 8;

export const SEGUNDOS = [5, 10, 15, 20];

// Colores de jugador: el valor real vive en tokens.css
export const COLORES = ['verde', 'cielo', 'naranja', 'rojo', 'rosa', 'lila', 'amarillo', 'blanco'];

// Textos de error que ve el jugador
export const ERRORES = {
  llena: 'La sala está llena',
  empezada: 'La partida ya empezó. Espera a la siguiente ronda',
  pocos: `Se necesitan al menos ${MIN_JUGADORES} jugadores`,
  noTurno: 'No es tu turno',
  ficha: 'Esa ficha no se puede sacar',
  respuesta: 'Respuesta no válida',
  segundos: 'Tiempo no válido',
  retos: 'Deja al menos un reto activo',
  fase: 'Eso no se puede hacer ahora',
  desconocido: 'Acción desconocida',
};

export function crearPartida(codigo, pisos = PISOS) {
  return {
    codigo,
    pisos,
    fase: 'lobby',
    jugadores: [],
    segundos: 10,
    retos: [...TIPOS],
    torre: crearTorre(pisos),
    turno: null,
    reto: null,
    ultimo: null,
    jugadas: 0,
    muerteSubita: false,
    ganador: null,
    perdedor: null,
    derrumbe: false,
  };
}

export function buscarJugador(estado, id) {
  return estado.jugadores.find((jugador) => jugador.id === id);
}

export function activos(estado) {
  return estado.jugadores.filter((jugador) => !jugador.fuera);
}

function limpiarTexto(valor, maximo) {
  return String(valor ?? '').trim().slice(0, maximo);
}

function nuevoReto(estado, piso, pos, ahora, azar) {
  const reto = sortearReto(azar, estado.retos);
  const conTiempo = reto.tipo === 'multiplicacion';

  return {
    ...reto,
    piso,
    pos,
    vence: conTiempo ? ahora + estado.segundos * 1000 : null,
  };
}

// Sin fichas válidas el reto llega sin elegir ficha
function iniciarTurno(estado, id, ahora, azar) {
  estado.turno = id;
  estado.reto = null;

  if (permitidas(estado.torre).length === 0) {
    estado.muerteSubita = true;
    estado.reto = nuevoReto(estado, null, null, ahora, azar);
  }
}

function siguiente(estado) {
  const total = estado.jugadores.length;
  const desde = estado.jugadores.findIndex((jugador) => jugador.id === estado.turno);

  for (let paso = 1; paso <= total; paso++) {
    const jugador = estado.jugadores[(desde + paso) % total];

    if (!jugador.fuera) {
      return jugador.id;
    }
  }

  return null;
}

function pasarTurno(estado, ahora, azar) {
  iniciarTurno(estado, siguiente(estado), ahora, azar);
}

function terminar(estado, ganador, perdedor, derrumbe) {
  estado.fase = 'fin';
  estado.turno = null;
  estado.reto = null;
  estado.ganador = ganador;
  estado.perdedor = perdedor;
  estado.derrumbe = derrumbe;
}

function fallar(estado, ahora, azar) {
  const jugador = buscarJugador(estado, estado.turno);
  const quedan = activos(estado);

  if (quedan.length > 2) {
    jugador.fuera = true;
    pasarTurno(estado, ahora, azar);
    return;
  }

  const otro = quedan.find((rival) => rival.id !== jugador.id);

  jugador.fuera = true;
  terminar(estado, otro?.id ?? null, jugador.id, true);
}

function cerrarReto(estado, respuesta, vencido, ahora, azar) {
  const reto = estado.reto;
  const resultado = resolver(reto, vencido ? null : respuesta, azar);

  estado.jugadas++;

  estado.ultimo = {
    n: estado.jugadas,
    id: estado.turno,
    ...reto,
    respuesta: vencido ? null : respuesta,
    vencido,
    ...resultado,
    acierto: resultado.acierto && !vencido,
  };

  if (!estado.ultimo.acierto) {
    fallar(estado, ahora, azar);
    return;
  }

  if (reto.piso !== null) {
    estado.torre = sacar(estado.torre, reto.piso, reto.pos);
  }

  pasarTurno(estado, ahora, azar);
}

// Si el color ya lo tiene otro, toma el primero libre
function colorLibre(estado, id, pedido) {
  const otros = estado.jugadores.filter((jugador) => jugador.id !== id);
  const usados = otros.map((jugador) => jugador.color);

  if (COLORES.includes(pedido) && !usados.includes(pedido)) {
    return pedido;
  }

  return COLORES.find((color) => !usados.includes(color)) ?? COLORES[0];
}

function unir(estado, accion) {
  const nombre = limpiarTexto(accion.nombre, 20) || 'Jugador';
  const color = colorLibre(estado, accion.id, accion.color);
  const existente = buscarJugador(estado, accion.id);

  if (existente) {
    existente.nombre = nombre;
    existente.color = color;
    existente.conectado = true;
    return;
  }

  if (estado.fase !== 'lobby') {
    return ERRORES.empezada;
  }

  if (estado.jugadores.length >= MAX_JUGADORES) {
    return ERRORES.llena;
  }

  estado.jugadores.push({
    id: accion.id,
    nombre,
    color,
    conectado: true,
    fuera: false,
  });
}

function salir(estado, accion) {
  if (estado.fase === 'lobby') {
    estado.jugadores = estado.jugadores.filter((jugador) => jugador.id !== accion.id);
    return;
  }

  const jugador = buscarJugador(estado, accion.id);

  if (jugador) {
    jugador.conectado = false;
  }
}

// El anfitrión lo pide cuando alguien no volvió a tiempo
function retirar(estado, accion, ahora) {
  const jugador = buscarJugador(estado, accion.id);

  if (estado.fase !== 'jugando' || !jugador || jugador.conectado || jugador.fuera) {
    return ERRORES.fase;
  }

  jugador.fuera = true;

  const quedan = activos(estado);

  if (quedan.length === 1) {
    terminar(estado, quedan[0].id, null, false);
    return;
  }

  if (estado.turno === jugador.id) {
    pasarTurno(estado, ahora, accion.azar);
  }
}

function configurar(estado, accion) {
  if (estado.fase !== 'lobby') {
    return ERRORES.fase;
  }

  if ('segundos' in accion && !SEGUNDOS.includes(accion.segundos)) {
    return ERRORES.segundos;
  }

  const retos = accion.retos ?? estado.retos;

  if (!Array.isArray(retos) || retos.length === 0 || retos.some((tipo) => !TIPOS.includes(tipo))) {
    return ERRORES.retos;
  }

  estado.segundos = accion.segundos ?? estado.segundos;
  estado.retos = TIPOS.filter((tipo) => retos.includes(tipo));
}

function iniciar(estado, accion, ahora) {
  if (estado.fase !== 'lobby') {
    return ERRORES.fase;
  }

  if (estado.jugadores.length < MIN_JUGADORES) {
    return ERRORES.pocos;
  }

  estado.fase = 'jugando';
  estado.torre = crearTorre(estado.pisos);
  estado.ultimo = null;
  estado.muerteSubita = false;

  iniciarTurno(estado, estado.jugadores[0].id, ahora, accion.azar);
}

function elegir(estado, accion, ahora) {
  if (estado.fase !== 'jugando' || estado.reto) {
    return ERRORES.fase;
  }

  if (accion.id !== estado.turno) {
    return ERRORES.noTurno;
  }

  if (!puedeSacar(estado.torre, accion.piso, accion.pos)) {
    return ERRORES.ficha;
  }

  estado.reto = nuevoReto(estado, accion.piso, accion.pos, ahora, accion.azar);
}

function responder(estado, accion, ahora) {
  if (estado.fase !== 'jugando' || !estado.reto) {
    return ERRORES.fase;
  }

  if (accion.id !== estado.turno) {
    return ERRORES.noTurno;
  }

  const vencido = estado.reto.vence !== null && ahora > estado.reto.vence;

  if (!vencido && !respuestaValida(estado.reto, accion.respuesta)) {
    return ERRORES.respuesta;
  }

  cerrarReto(estado, accion.respuesta, vencido, ahora, accion.azar);
}

// El anfitrión lo pide cuando se acaba el tiempo
function vencer(estado, accion, ahora) {
  const vence = estado.reto?.vence;

  if (estado.fase !== 'jugando' || !vence || ahora < vence) {
    return ERRORES.fase;
  }

  cerrarReto(estado, null, true, ahora, accion.azar);
}

function nuevaRonda(estado) {
  if (estado.fase !== 'fin') {
    return ERRORES.fase;
  }

  const pisos = estado.pisos;
  const segundos = estado.segundos;
  const retos = estado.retos;
  const jugadas = estado.jugadas;
  const jugadores = estado.jugadores.filter((jugador) => jugador.conectado);

  Object.assign(estado, crearPartida(estado.codigo, pisos));

  // El contador sigue para que las pantallas distingan cada jugada
  estado.jugadas = jugadas;
  estado.segundos = segundos;
  estado.retos = retos;
  estado.jugadores = jugadores.map((jugador) => ({ ...jugador, fuera: false }));
}

const ACCIONES = {
  unir,
  salir,
  retirar,
  configurar,
  iniciar,
  elegir,
  responder,
  vencer,
  nuevaRonda,
};

// Devuelve { estado, error }. Si hay error, el estado no cambia.
export function aplicar(estadoActual, accion, ahora = Date.now()) {
  const manejar = ACCIONES[accion?.tipo];

  if (!manejar) {
    return {
      estado: estadoActual,
      error: ERRORES.desconocido,
    };
  }

  const estado = structuredClone(estadoActual);
  const error = manejar(estado, accion, ahora);

  if (error) {
    return {
      estado: estadoActual,
      error,
    };
  }

  return {
    estado,
    error: null,
  };
}
