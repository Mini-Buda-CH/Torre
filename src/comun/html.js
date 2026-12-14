// Ayudas para armar HTML de las vistas

import { COLORES } from '../partida/partida.js';

export { COLORES };

export const LADOS_FICHA = ['izquierda', 'centro', 'derecha'];

export function esc(valor) {
  return String(valor ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

export function colorJugador(color) {
  const nombre = COLORES.includes(color) ? color : 'blanco';

  return `style="--color-ficha: var(--jugador-${nombre})"`;
}

export function logo(clase = '') {
  return `<img class="logo ${clase}" src="assets/logo/logo-blanco.png" alt="Mini Buda" />`;
}

// Iconos en trazo, sin emojis
const TRAZOS = {
  salir: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  girar: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5"/>',
  cerrar: '<path d="M6 6l12 12M18 6L6 18"/>',
  sonido: '<path d="M11 5L6 9H2v6h4l5 4V5zM15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>',
  silencio: '<path d="M11 5L6 9H2v6h4l5 4V5zM22 9l-6 6M16 9l6 6"/>',
  proyector: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>',
};

export function icono(nombre) {
  return `
    <svg
      viewBox="0 0 24 24"
      width="22"
      height="22"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >${TRAZOS[nombre]}</svg>
  `;
}

export function nombreFicha(piso, pos) {
  return `Piso ${piso + 1}, ${LADOS_FICHA[pos]}`;
}

// Barra de tiempo: avanza sola con CSS, sin repintar
export function barraTiempo(vence, segundos, ahora) {
  if (!vence) {
    return '';
  }

  const total = segundos * 1000;
  const pasado = Math.min(total, Math.max(0, total - (vence - ahora)));

  return `
    <div class="tiempo" role="presentation">
      <span style="animation-duration: ${total}ms; animation-delay: -${pasado}ms"></span>
    </div>
  `;
}

// Solo repinta si el HTML cambió, para no cortar animaciones
const ultimo = new WeakMap();

export function pintar(elemento, html) {
  if (!elemento || ultimo.get(elemento) === html) {
    return false;
  }

  ultimo.set(elemento, html);
  elemento.innerHTML = html;

  return true;
}

// Lista de jugadores con su estado en la partida
export function listaJugadores(estado) {
  const filas = estado.jugadores.map((jugador) => {
    const turno = estado.turno === jugador.id;
    const ganador = estado.ganador === jugador.id;

    let nota = '';

    if (ganador) {
      nota = 'Gana';
    } else if (jugador.fuera) {
      nota = 'Fuera';
    } else if (!jugador.conectado) {
      nota = 'Sin conexión';
    } else if (turno) {
      nota = 'Turno';
    }

    const clases = [];

    if (turno) {
      clases.push('en-turno');
    }

    if (jugador.fuera) {
      clases.push('fuera');
    }

    if (ganador) {
      clases.push('ganador');
    }


    return `
      <li class="${clases.join(' ')}" ${colorJugador(jugador.color)}>
        <span class="ficha-color" aria-hidden="true"></span>
        <span class="nombre">${esc(jugador.nombre)}</span>
        ${nota ? `<small>${nota}</small>` : ''}
      </li>
    `;
  });

  return `<ol class="jugadores">${filas.join('')}</ol>`;
}
