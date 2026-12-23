// Pantalla grande: anfitrión de la sala

import { esc, logo, icono, listaJugadores, pintar } from '../comun/html.js';
import { SEGUNDOS, MIN_JUGADORES, MAX_JUGADORES, buscarJugador, activos } from '../partida/partida.js';
import { tarjetaReto } from '../retos/vista.js';
import { LIMITE_MINIMO, LIMITE_MAXIMO } from '../retos/retos.js';

function botonSonido(sonido) {
  return `
    <button
      class="fantasma icono-solo"
      data-accion="sonido"
      aria-pressed="${sonido}"
      aria-label="Sonido"
    >${icono(sonido ? 'sonido' : 'silencio')}</button>
  `;
}

function botonProyector(clase = '') {
  return `
    <button class="fantasma ${clase}" data-accion="proyector">
      ${icono('proyector')}
      <span>Proyector</span>
    </button>
  `;
}

function botonCerrar() {
  return `
    <button class="fantasma" data-accion="salir">
      ${icono('salir')}
      <span>Salir</span>
    </button>
  `;
}

function marca(extra = '') {
  return `
    <header class="marca">
      ${logo()}
      <p class="marca-nombre">Torre</p>
      ${extra}
    </header>
  `;
}

function barra(estado, proyectando, sonido) {
  if (proyectando) {
    return marca(`<p class="marca-sala">Sala ${esc(estado.codigo)}</p>`);
  }

  return `
    <header class="barra">
      ${logo()}
      <h1 class="oculto">Torre</h1>
      <p class="clave-mini">Sala ${esc(estado.codigo)}</p>
      ${botonSonido(sonido)}
      ${botonProyector()}
      ${botonCerrar()}
    </header>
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
    <fieldset>
      <legend class="subtitulo">${titulo}</legend>
      <div class="limites">
        ${campoLimite(numero, 0, 'Desde')}
        <span aria-hidden="true">a</span>
        ${campoLimite(numero, 1, 'Hasta')}
      </div>
    </fieldset>
  `;
}

// Sala de espera de la laptop: cómo entrar a la izquierda, jugadores y ajustes a la derecha
function lobby(ctx) {
  const estado = ctx.estado;
  const faltan = estado.jugadores.length < MIN_JUGADORES;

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
    <main class="lobby fase-lobby">
      <header class="barra">
        ${logo()}
        <div class="mandos">
          ${botonSonido(ctx.sonido)}
          ${botonCerrar()}
        </div>
      </header>
      <section class="lobby-sala">
        <h1 class="titulo">Torre</h1>
        <p class="cuerpo">Escanea el código o entra con la clave de sala.</p>
        <div class="lobby-codigo">
          <div class="qr">${ctx.qr}</div>
          <p class="clave"><span>${esc(estado.codigo)}</span><small>${esc(ctx.urlUnirse)}</small></p>
        </div>
      </section>
      <section class="lobby-panel">
        <h2 class="subtitulo">Jugadores (${estado.jugadores.length}/${MAX_JUGADORES})</h2>
        ${jugadoresEnSala(estado)}
        <div class="dupla">
          ${rango('a', 'Número 1')}
          ${rango('b', 'Número 2')}
        </div>
        <div>
          <h2 class="subtitulo">Tiempo para multiplicar</h2>
          <div class="grupo">${tiempos.join('')}</div>
        </div>
        <div class="acciones">
          ${botonProyector('grande proyector')}
          <button class="primario grande" data-accion="iniciar" ${faltan ? 'disabled' : ''}>
            ${faltan ? `Falta ${MIN_JUGADORES} jugador` : 'Iniciar partida'}
          </button>
        </div>
      </section>
    </main>
  `;
}

function jugadoresEnSala(estado) {
  return estado.jugadores.length ? listaJugadores(estado) : '<p class="tenue">Esperando jugadores.</p>';
}

// El valor va aparte del HTML: así cambiar un límite no repinta ni quita el foco
function llenarLimites(raiz, limites) {
  for (const campo of raiz.querySelectorAll('[data-numero]')) {
    campo.value = limites[campo.dataset.numero][campo.dataset.lado];
  }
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

// Sala de espera del proyector: QR y clave en grande, sin controles
function proyectarSala(ctx) {
  const estado = ctx.estado;

  return `
    <main class="proyectar">
      ${marca()}
      <div class="qr">${ctx.qr}</div>
      <section class="proyectar-texto">
        <h1 class="titulo">Siéntate a la mesa</h1>
        <p class="cuerpo">Escanea el código o escribe la clave en tu celular.</p>
        <p class="proyectar-url">${esc(ctx.urlUnirse)}</p>
        <p class="proyectar-clave">${esc(estado.codigo)}</p>
        ${jugadoresEnSala(estado)}
      </section>
    </main>
  `;
}

const PANELES = {
  jugando: enJuego,
  fin,
};

export function montarMonitor(raiz, ctx) {
  raiz.dataset.vista = 'monitor';

  if (ctx.estado.fase === 'lobby') {
    pintar(raiz, ctx.proyectando ? proyectarSala(ctx) : lobby(ctx));
    llenarLimites(raiz, ctx.estado.limites);
    return;
  }

  pintar(raiz, `
    <main class="sala monitor fase-${ctx.estado.fase}">
      ${barra(ctx.estado, ctx.proyectando, ctx.sonido)}
      <div class="escenario" data-lienzo></div>
      ${PANELES[ctx.estado.fase](ctx)}
    </main>
  `);
}
