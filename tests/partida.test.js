import test from 'node:test';
import assert from 'node:assert/strict';

import { aplicar, crearPartida, buscarJugador, activos, ERRORES } from '../src/partida/partida.js';
import { permitidas } from '../src/torre/torre.js';

// Azar fijo: 0 sortea multiplicación 5 x 11
const MULTIPLICA = () => 0;

// Azar fijo: 0.5 sortea volado y sale cruz
const VOLADO = () => 0.5;

// Aplica una acción y falla si hubo error
function hacer(estado, accion, ahora = 0) {
  const resultado = aplicar(estado, accion, ahora);

  assert.equal(resultado.error, null, `${accion.tipo}: ${resultado.error}`);

  return resultado.estado;
}

function partida(ids) {
  let estado = crearPartida('ABCDE');

  for (const id of ids) {
    estado = hacer(estado, { tipo: 'unir', id, nombre: id });
  }

  return hacer(estado, { tipo: 'iniciar' });
}

function elegir(estado, azar = MULTIPLICA, ahora = 0) {
  const { piso, pos } = permitidas(estado.torre)[0];

  return hacer(estado, { tipo: 'elegir', id: estado.turno, piso, pos, azar }, ahora);
}

function acertar(estado) {
  estado = elegir(estado);

  return hacer(estado, { tipo: 'responder', id: estado.turno, respuesta: 55 });
}

function fallar(estado) {
  estado = elegir(estado);

  return hacer(estado, { tipo: 'responder', id: estado.turno, respuesta: 1 });
}

test('se necesitan 2 jugadores y caben 8', () => {
  let estado = crearPartida('ABCDE');

  estado = hacer(estado, { tipo: 'unir', id: 'a', nombre: 'Ana' });

  assert.equal(aplicar(estado, { tipo: 'iniciar' }).error, ERRORES.pocos);

  for (let i = 1; i < 8; i++) {
    estado = hacer(estado, { tipo: 'unir', id: `j${i}`, nombre: 'J' });
  }

  assert.equal(aplicar(estado, { tipo: 'unir', id: 'extra', nombre: 'X' }).error, ERRORES.llena);
});

test('los turnos siguen el orden de llegada', () => {
  let estado = partida(['a', 'b', 'c']);

  assert.equal(estado.turno, 'a');

  estado = acertar(estado);

  assert.equal(estado.turno, 'b');
  assert.equal(estado.ultimo.acierto, true);
  assert.equal(estado.torre.length, 19);

  estado = acertar(estado);
  estado = acertar(estado);

  assert.equal(estado.turno, 'a');
});

test('solo el jugador en turno elige y responde', () => {
  const estado = partida(['a', 'b']);

  assert.equal(aplicar(estado, { tipo: 'elegir', id: 'b', piso: 5, pos: 1 }).error, ERRORES.noTurno);
  assert.equal(aplicar(estado, { tipo: 'elegir', id: 'a', piso: 0, pos: 1 }).error, ERRORES.ficha);
  assert.equal(aplicar(estado, { tipo: 'responder', id: 'a', respuesta: 3 }).error, ERRORES.fase);
});

test('con más de dos, quien falla sale y la ficha se queda', () => {
  let estado = partida(['a', 'b', 'c']);
  const torre = estado.torre;

  estado = fallar(estado);

  assert.equal(buscarJugador(estado, 'a').fuera, true);
  assert.deepEqual(estado.torre, torre);
  assert.equal(estado.turno, 'b');
  assert.equal(estado.fase, 'jugando');

  estado = acertar(estado);

  assert.equal(estado.turno, 'c');

  estado = acertar(estado);

  assert.equal(estado.turno, 'b');
});

test('con dos, quien falla tira la torre y gana el otro', () => {
  let estado = partida(['a', 'b', 'c']);

  estado = fallar(estado);
  estado = acertar(estado);
  estado = fallar(estado);

  assert.equal(estado.fase, 'fin');
  assert.equal(estado.derrumbe, true);
  assert.equal(estado.ganador, 'b');
  assert.equal(estado.perdedor, 'c');
});

test('el tiempo de la multiplicación se vence', () => {
  let estado = partida(['a', 'b', 'c']);

  assert.equal(estado.segundos, 10);
  assert.equal(aplicar(estado, { tipo: 'configurar', segundos: 20 }).error, ERRORES.fase);

  estado = elegir(estado, MULTIPLICA, 1000);

  assert.equal(estado.reto.vence, 11000);

  // Responder tarde cuenta como error
  const tarde = hacer(estado, { tipo: 'responder', id: 'a', respuesta: 55 }, 11001);

  assert.equal(tarde.ultimo.acierto, false);
  assert.equal(buscarJugador(tarde, 'a').fuera, true);

  assert.equal(aplicar(estado, { tipo: 'vencer' }, 5000).error, ERRORES.fase);

  const vencido = hacer(estado, { tipo: 'vencer' }, 11000);

  assert.equal(vencido.ultimo.vencido, true);
  assert.equal(buscarJugador(vencido, 'a').fuera, true);
});

test('el tiempo se elige en el lobby', () => {
  let estado = crearPartida('ABCDE');

  estado = hacer(estado, { tipo: 'configurar', segundos: 20 });

  assert.equal(estado.segundos, 20);
  assert.equal(aplicar(estado, { tipo: 'configurar', segundos: 7 }).error, ERRORES.segundos);
});

test('volado y dados no tienen tiempo y la respuesta se valida', () => {
  let estado = partida(['a', 'b']);

  estado = elegir(estado, VOLADO);

  assert.equal(estado.reto.tipo, 'volado');
  assert.equal(estado.reto.vence, null);
  assert.equal(aplicar(estado, { tipo: 'responder', id: 'a', respuesta: 'par' }).error, ERRORES.respuesta);

  estado = hacer(estado, { tipo: 'responder', id: 'a', respuesta: 'cruz', azar: VOLADO });

  assert.equal(estado.ultimo.acierto, true);
  assert.equal(estado.ultimo.lado, 'cruz');
});

test('sin fichas válidas sigue la muerte súbita', () => {
  let estado = crearPartida('ABCDE', 4);

  estado = hacer(estado, { tipo: 'unir', id: 'a', nombre: 'a' });
  estado = hacer(estado, { tipo: 'unir', id: 'b', nombre: 'b' });
  estado = hacer(estado, { tipo: 'iniciar', azar: MULTIPLICA });

  assert.equal(estado.muerteSubita, true);
  assert.equal(estado.turno, 'a');
  assert.equal(estado.reto.tipo, 'multiplicacion');
  assert.equal(estado.reto.piso, null);

  estado = hacer(estado, { tipo: 'responder', id: 'a', respuesta: 55, azar: MULTIPLICA });

  assert.equal(estado.turno, 'b');
  assert.ok(estado.reto);
  assert.equal(estado.torre.length, 4);

  estado = hacer(estado, { tipo: 'responder', id: 'b', respuesta: 1 });

  assert.equal(estado.fase, 'fin');
  assert.equal(estado.ganador, 'a');
});

test('quien se desconecta y no vuelve sale de la partida', () => {
  let estado = partida(['a', 'b', 'c']);

  estado = elegir(estado);
  estado = hacer(estado, { tipo: 'salir', id: 'a' });

  assert.equal(buscarJugador(estado, 'a').conectado, false);
  assert.equal(estado.turno, 'a');

  // Vuelve a tiempo
  estado = hacer(estado, { tipo: 'unir', id: 'a', nombre: 'a' });

  assert.equal(buscarJugador(estado, 'a').conectado, true);

  estado = hacer(estado, { tipo: 'salir', id: 'a' });
  estado = hacer(estado, { tipo: 'retirar', id: 'a' });

  assert.equal(buscarJugador(estado, 'a').fuera, true);
  assert.equal(estado.turno, 'b');
  assert.equal(estado.reto, null);

  estado = hacer(estado, { tipo: 'salir', id: 'c' });
  estado = hacer(estado, { tipo: 'retirar', id: 'c' });

  assert.equal(estado.fase, 'fin');
  assert.equal(estado.ganador, 'b');
  assert.equal(estado.derrumbe, false);
  assert.equal(activos(estado).length, 1);
});

test('retirar a alguien conectado no hace nada', () => {
  const estado = partida(['a', 'b']);

  assert.equal(aplicar(estado, { tipo: 'retirar', id: 'a' }).error, ERRORES.fase);
});

test('no se entra a una partida empezada', () => {
  const estado = partida(['a', 'b']);

  assert.equal(aplicar(estado, { tipo: 'unir', id: 'z', nombre: 'Z' }).error, ERRORES.empezada);
});

test('nueva ronda arma otra torre con los mismos jugadores', () => {
  let estado = partida(['a', 'b']);

  estado = fallar(estado);
  estado = hacer(estado, { tipo: 'nuevaRonda' });

  assert.equal(estado.fase, 'lobby');
  assert.equal(estado.torre.length, 18);
  assert.ok(estado.jugadores.every((jugador) => !jugador.fuera));
  assert.equal(estado.ganador, null);
});

test('cada jugador tiene un color distinto', () => {
  let estado = crearPartida('ABCDE');

  estado = hacer(estado, { tipo: 'unir', id: 'a', nombre: 'a', color: 'rojo' });
  estado = hacer(estado, { tipo: 'unir', id: 'b', nombre: 'b', color: 'rojo' });
  estado = hacer(estado, { tipo: 'unir', id: 'c', nombre: 'c', color: 'inventado' });

  assert.deepEqual(estado.jugadores.map((jugador) => jugador.color), ['rojo', 'verde', 'cielo']);

  // Al volver conserva su color
  estado = hacer(estado, { tipo: 'unir', id: 'a', nombre: 'a', color: 'rojo' });

  assert.equal(buscarJugador(estado, 'a').color, 'rojo');
});
