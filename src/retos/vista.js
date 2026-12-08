// HTML de los retos: lo que se pregunta y cómo salió

import { esc, barraTiempo, nombreFicha } from '../comun/html.js';

// Nombre de cada reto en pantalla
const NOMBRES = {
  multiplicacion: 'Multiplica',
  volado: 'Volado',
  dados: 'Dados',
};

// Milisegundos que tarda en caer la moneda o los dados antes de mostrar el resultado
export const ESPERA = {
  volado: 1600,
  dados: 1500,
};

// Puntos de cada cara del dado en una rejilla de 3 x 3
const PUNTOS = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

// Cara del cubo donde vive cada valor
const CARAS = [
  ['frente', 1],
  ['arriba', 2],
  ['derecha', 3],
  ['izquierda', 4],
  ['abajo', 5],
  ['atras', 6],
];

export function nombreReto(tipo) {
  return NOMBRES[tipo] ?? '';
}

function pregunta(reto) {
  if (reto.tipo === 'multiplicacion') {
    return `${reto.a} × ${reto.b}`;
  }

  if (reto.tipo === 'volado') {
    return 'Cara o cruz';
  }

  return 'Par o impar';
}

function ficha(reto) {
  if (reto.piso === null) {
    return 'Muerte súbita: sin ficha';
  }

  return nombreFicha(reto.piso, reto.pos);
}

// Tarjeta del reto en curso. Con mando, el jugador en turno responde aquí.
export function tarjetaReto(estado, { nombre, mando, ahora }) {
  const reto = estado.reto;
  const tiempo = barraTiempo(reto.vence, estado.segundos, ahora);

  return `
    <section class="tarjeta reto reto-${reto.tipo}" aria-live="polite">
      <p class="etiqueta">${esc(nombre)}: ${ficha(reto)}</p>
      <h2 class="subtitulo">${nombreReto(reto.tipo)}</h2>
      <p class="pregunta">${pregunta(reto)}</p>
      ${tiempo}
      ${mando ? respuesta(reto) : ''}
    </section>
  `;
}

function respuesta(reto) {
  if (reto.tipo === 'multiplicacion') {
    return `
      <form class="fila" data-formulario="respuesta">
        <label class="oculto" for="respuesta">Resultado</label>
        <input
          id="respuesta"
          name="respuesta"
          inputmode="numeric"
          pattern="[0-9]*"
          maxlength="4"
          autocomplete="off"
          enterkeyhint="send"
          required
        />
        <button class="primario" type="submit">Responder</button>
      </form>
    `;
  }

  const opciones = reto.tipo === 'volado' ? ['cara', 'cruz'] : ['par', 'impar'];

  const botones = opciones.map((opcion) => {
    return `
      <button class="secundario grande" data-accion="responder" data-valor="${opcion}">
        ${opcion}
      </button>
    `;
  });

  return `<div class="dupla">${botones.join('')}</div>`;
}

function moneda(lado) {
  return `
    <div class="moneda" style="--giro: ${lado === 'cara' ? 0 : 180}deg" aria-hidden="true">
      <span class="lado cara"><img src="assets/logo/logo-negro.png" alt="" /></span>
      <span class="lado cruz">Cruz</span>
    </div>
  `;
}

function dado(valor, indice) {
  const caras = CARAS.map(([nombre, numero]) => {
    const puntos = Array.from({ length: 9 }, (_, i) => {
      const clase = PUNTOS[numero].includes(i) ? ' class="punto"' : '';

      return `<i${clase}></i>`;
    });

    return `<span class="cara-dado ${nombre}">${puntos.join('')}</span>`;
  });

  return `
    <div class="dado muestra-${valor}" style="--retraso: ${indice * 120}ms">
      ${caras.join('')}
    </div>
  `;
}

function animacion(ultimo) {
  if (ultimo.tipo === 'volado') {
    return moneda(ultimo.lado);
  }

  if (ultimo.tipo === 'dados') {
    return `<div class="dados" aria-hidden="true">${ultimo.dados.map(dado).join('')}</div>`;
  }

  return `<p class="pregunta">${ultimo.a} × ${ultimo.b} = ${ultimo.correcta}</p>`;
}

function detalle(ultimo, nombre) {
  if (ultimo.vencido) {
    return `A ${esc(nombre)} se le acabó el tiempo`;
  }

  if (ultimo.tipo === 'volado') {
    return `${esc(nombre)} eligió ${ultimo.respuesta}. Salió ${ultimo.lado}`;
  }

  if (ultimo.tipo === 'dados') {
    const suma = ultimo.dados[0] + ultimo.dados[1];

    return `${esc(nombre)} eligió ${ultimo.respuesta}. Suman ${suma}, ${ultimo.paridad}`;
  }

  return `${esc(nombre)} respondió ${esc(ultimo.respuesta)}`;
}

function veredicto(ultimo, estado, nombre) {
  if (ultimo.acierto) {
    return ultimo.piso === null ? 'Sigue en pie' : 'La ficha sube a la cima';
  }

  if (estado.derrumbe && estado.perdedor === ultimo.id) {
    return `${esc(nombre)} tira la torre`;
  }

  return `${esc(nombre)} sale de la partida`;
}

// Aviso grande al cerrar cada reto
export function resultado(ultimo, estado, nombre) {
  const clase = ultimo.acierto ? 'acierto' : 'error';
  const titulo = ultimo.acierto ? 'Correcto' : 'Falló';

  return `
    <div class="resultado-caja ${clase}" role="status" style="--espera: ${ESPERA[ultimo.tipo] ?? 0}ms">
      ${animacion(ultimo)}
      <h2 class="titulo-resultado">${titulo}</h2>
      <p class="cuerpo">${detalle(ultimo, nombre)}</p>
      <p class="veredicto">${veredicto(ultimo, estado, nombre)}</p>
    </div>
  `;
}
