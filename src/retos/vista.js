// HTML de los retos: lo que se pregunta y cómo salió

import { esc, barraTiempo, nombreFicha } from '../comun/html.js';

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
    <section class="tarjeta reto" aria-live="polite">
      <p class="etiqueta">${esc(nombre)}: ${ficha(reto)}</p>
      <h2 class="subtitulo">Multiplica</h2>
      <p class="pregunta">${reto.a} × ${reto.b}</p>
      ${tiempo}
      ${mando ? respuesta() : ''}
    </section>
  `;
}

function respuesta() {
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

function detalle(ultimo, nombre) {
  if (ultimo.vencido) {
    return `A ${esc(nombre)} se le acabó el tiempo`;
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
    <div class="resultado-caja ${clase}">
      <p class="pregunta">${ultimo.a} × ${ultimo.b} = ${ultimo.correcta}</p>
      <h2 class="titulo-resultado">${titulo}</h2>
      <p class="cuerpo">${detalle(ultimo, nombre)}</p>
      <p class="veredicto">${veredicto(ultimo, estado, nombre)}</p>
    </div>
  `;
}
