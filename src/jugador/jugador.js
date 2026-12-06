// Celular: jugador o espectador

import { esc, logo, icono, listaJugadores, nombreFicha, colorJugador, pintar } from '../comun/html.js';
import { buscarJugador } from '../partida/partida.js';
import { permitidas } from '../torre/torre.js';
import { tarjetaReto } from '../retos/vista.js';

function aviso(ctx, yo, enTurno) {
  const estado = ctx.estado;

  if (estado.fase === 'lobby') {
    if (ctx.soloVer) {
      return 'Esperando que empiece la partida';
    }

    return 'Ya estás dentro. Espera a que el monitor inicie';
  }

  if (estado.fase === 'fin') {
    const ganador = buscarJugador(estado, estado.ganador);

    return estado.ganador === ctx.yo.id ? 'Ganaste' : `Gana ${esc(ganador?.nombre ?? 'nadie')}`;
  }

  if (yo?.fuera) {
    return 'Saliste de la partida. Sigue mirando';
  }

  if (enTurno && !estado.reto) {
    return 'Tu turno: toca una ficha que brille';
  }

  if (enTurno) {
    return 'Tu turno: responde el reto';
  }

  return `Turno de ${esc(buscarJugador(estado, estado.turno)?.nombre ?? '')}`;
}

// Otra forma de elegir: sirve con teclado y si no hay 3D
function lista(estado) {
  const opciones = permitidas(estado.torre).map(({ piso, pos }) => {
    return `<option value="${piso}-${pos}">${nombreFicha(piso, pos)}</option>`;
  });

  return `
    <details class="lista-fichas">
      <summary>Elegir de una lista</summary>
      <form class="fila" data-formulario="ficha">
        <label class="oculto" for="ficha">Ficha</label>
        <select id="ficha" name="ficha">${opciones.join('')}</select>
        <button class="primario" type="submit">Sacar</button>
      </form>
    </details>
  `;
}

function mando(ctx, enTurno) {
  const estado = ctx.estado;

  if (estado.fase === 'fin') {
    return listaJugadores(estado);
  }

  if (estado.fase === 'lobby') {
    return listaJugadores(estado);
  }

  if (estado.reto) {
    const nombre = buscarJugador(estado, estado.turno)?.nombre ?? '';

    return tarjetaReto(estado, {
      nombre: enTurno ? 'Tú' : nombre,
      mando: enTurno,
      ahora: ctx.ahora,
    });
  }

  if (enTurno) {
    return lista(estado);
  }

  return listaJugadores(estado);
}

export function montarJugador(raiz, ctx) {
  const estado = ctx.estado;
  const yo = buscarJugador(estado, ctx.yo.id);
  const enTurno = !ctx.soloVer && estado.fase === 'jugando' && estado.turno === ctx.yo.id;
  const color = yo?.color ?? ctx.yo.color;
  const quien = ctx.soloVer ? 'Solo ver' : esc(ctx.yo.nombre);

  raiz.dataset.vista = 'jugador';

  return pintar(raiz, `
    <main class="sala movil fase-${estado.fase}${enTurno ? ' mi-turno' : ''}">
      <header class="barra">
        ${logo()}
      <h1 class="oculto">Torre</h1>
        <p class="clave-mini" ${colorJugador(color)}>
          <span class="ficha-color" aria-hidden="true"></span>
          ${quien} · Sala ${esc(estado.codigo)}
        </p>
        <button class="fantasma icono-solo" data-accion="salir" aria-label="Salir">
          ${icono('salir')}
        </button>
      </header>
      <p class="aviso-turno" aria-live="polite">${aviso(ctx, yo, enTurno)}</p>
      <div class="escenario" data-lienzo></div>
      <section class="mando">${mando(ctx, enTurno)}</section>
    </main>
  `);
}
