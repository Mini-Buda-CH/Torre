// Pantalla grande: anfitrión de la sala

import { esc, logo, icono, listaJugadores, pintar } from '../comun/html.js';
import { SEGUNDOS, MIN_JUGADORES, buscarJugador, activos } from '../partida/partida.js';
import { tarjetaReto } from '../retos/vista.js';
import { LIMITE_MINIMO, LIMITE_MAXIMO } from '../retos/retos.js';

function barra(estado, proyectando, sonido) {
  const botones = `
    <button
      class="fantasma icono-solo"
      data-accion="sonido"
      aria-pressed="${sonido}"
      aria-label="Sonido"
    >${icono(sonido ? 'sonido' : 'silencio')}</button>
    <button class="fantasma" data-accion="proyector">
      ${icono('proyector')}
      <span>Proyector</span>
    </button>
    <button class="fantasma" data-accion="salir">
      ${icono('salir')}
      <span>Cerrar sala</span>
    </button>
  `;

  return `
    <header class="barra">
      ${logo()}
      <h1 class="oculto">Torre</h1>
      <p class="clave-mini">Sala ${esc(estado.codigo)}</p>
      ${proyectando ? '' : botones}
    </header>
  `;
}

function lobby(ctx) {
  const estado = ctx.estado;
  const faltan = estado.jugadores.length < MIN_JUGADORES;
  const vacia = '<p class="tenue">Escanea el QR o escribe la clave para entrar.</p>';
  const lista = estado.jugadores.length ? listaJugadores(estado) : vacia;

  const tiempos = SEGUNDOS.map((segundos) => {
    const activo = estado.segundos === segundos;

    return `
      <button
        class="opcion"
        data-accion="segundos"
        data-valor="${segundos}"
        aria-pressed="${activo}"
      >${segundos} s</button>
    `;
  });

  return `
    <aside class="panel panel-lobby">
      <h2 class="titulo">Torre</h2>
      <div class="union">
        <div class="qr">${ctx.qr}</div>
        <p class="clave"><span>${esc(estado.codigo)}</span><small>${esc(ctx.urlUnirse)}</small></p>
      </div>
      <div>
        <h2 class="subtitulo">Jugadores ${estado.jugadores.length} de 8</h2>
        ${lista}
      </div>
      ${ctx.proyectando ? '' : controles(tiempos, faltan)}
    </aside>
  `;
}

function campoLimite(numero, lado, texto) {
  return `
    <input
      type="number"
      aria-label="${texto}"
      data-numero="${numero}"
      data-lado="${lado}"
      min="${LIMITE_MINIMO}"
      max="${LIMITE_MAXIMO}"
      inputmode="numeric"
    />
  `;
}

function rango(numero, titulo) {
  return `
    <fieldset class="ajustes">
      <legend class="etiqueta">${titulo}</legend>
      <div class="limites">
        ${campoLimite(numero, 0, 'Desde')}
        <span aria-hidden="true">a</span>
        ${campoLimite(numero, 1, 'Hasta')}
      </div>
    </fieldset>
  `;
}

// El valor va aparte del HTML: así cambiar un límite no repinta ni quita el foco
function llenarLimites(raiz, limites) {
  for (const campo of raiz.querySelectorAll('[data-numero]')) {
    campo.value = limites[campo.dataset.numero][campo.dataset.lado];
  }
}

// Ajustes e inicio: solo en la ventana que controla la sala
function controles(tiempos, faltan) {
  return `
    <div class="dupla">
      ${rango('a', 'Número 1')}
      ${rango('b', 'Número 2')}
    </div>
    <div class="ajustes">
      <p class="etiqueta">Tiempo para multiplicar</p>
      <div class="grupo">${tiempos.join('')}</div>
    </div>
    <button class="primario grande" data-accion="iniciar" ${faltan ? 'disabled' : ''}>
      Iniciar partida
    </button>
    ${faltan ? `<p class="tenue">Se necesita al menos ${MIN_JUGADORES} jugador.</p>` : ''}
  `;
}

function enJuego(ctx) {
  const estado = ctx.estado;
  const jugador = buscarJugador(estado, estado.turno);
  const nombre = jugador?.nombre ?? '';

  const etiqueta = estado.muerteSubita ? 'Muerte súbita' : `Torre de ${estado.torre.length} pisos`;

  let reto = `
    <section class="tarjeta espera">
      <p class="etiqueta">Turno</p>
      <h2 class="subtitulo">${esc(nombre)}</h2>
      <p class="tenue">Elige en su celular una ficha que brille.</p>
    </section>
  `;

  if (estado.reto) {
    reto = tarjetaReto(estado, {
      nombre,
      mando: false,
      ahora: ctx.ahora,
    });
  }

  return `
    <aside class="panel">
      <p class="etiqueta">${etiqueta}</p>
      ${reto}
      <div>
        <h2 class="subtitulo">Quedan ${activos(estado).length}</h2>
        ${listaJugadores(estado)}
      </div>
    </aside>
  `;
}

function fin(ctx) {
  const estado = ctx.estado;
  const ganador = buscarJugador(estado, estado.ganador);
  const perdedor = buscarJugador(estado, estado.perdedor);
  const etiqueta = estado.derrumbe ? `${esc(perdedor?.nombre)} tiró la torre` : 'Fin de la partida';

  return `
    <aside class="panel panel-fin">
      <p class="etiqueta">${etiqueta}</p>
      <h2 class="titulo">${ganador ? `Gana ${esc(ganador.nombre)}` : 'Fin'}</h2>
      ${listaJugadores(estado)}
      ${ctx.proyectando ? '' : `
        <button class="primario grande" data-accion="nuevaRonda">
          ${icono('girar')}
          <span>Otra ronda</span>
        </button>
      `}
    </aside>
  `;
}

const PANELES = {
  lobby,
  jugando: enJuego,
  fin,
};

export function montarMonitor(raiz, ctx) {
  raiz.dataset.vista = 'monitor';

  pintar(raiz, `
    <main class="sala monitor fase-${ctx.estado.fase}">
      ${barra(ctx.estado, ctx.proyectando, ctx.sonido)}
      <div class="escenario" data-lienzo></div>
      ${PANELES[ctx.estado.fase](ctx)}
    </main>
  `);

  llenarLimites(raiz, ctx.estado.limites);
}
