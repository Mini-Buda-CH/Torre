// Portada y perfil antes de entrar a una sala

import { COLORES, esc, logo, colorJugador } from '../comun/html.js';

const ROLES = [
  ['jugador', 'Jugar', 'Sacas fichas y respondes retos desde tu celular.'],
  ['espectador', 'Solo ver', 'Sigues la torre sin jugar.'],
];

function portada(ctx) {
  return `
    <main class="inicio">
      ${logo('logo-grande')}
      <h1 class="titulo">Torre</h1>
      <p class="cuerpo">Saca una ficha, acierta el reto y súbela a la cima. Quien falla, tira la torre.</p>
      <div class="acciones">
        <button class="primario grande" data-accion="crear">Crear sala</button>
        <form class="unirse" data-formulario="unirse">
          <label for="codigo">Clave de sala</label>
          <div class="fila">
            <input
              id="codigo"
              name="codigo"
              autocomplete="off"
              autocapitalize="characters"
              maxlength="5"
              placeholder="ABCDE"
              value="${esc(ctx.codigo)}"
              required
            />
            <button class="secundario" type="submit">Unirme</button>
          </div>
        </form>
      </div>
    </main>
  `;
}

function perfil(ctx) {
  const colores = COLORES.map((color) => {
    const activo = ctx.yo.color === color;

    return `
      <button
        type="button"
        class="muestra"
        data-accion="color"
        data-valor="${color}"
        aria-pressed="${activo}"
        aria-label="Color ${color}"
        ${colorJugador(color)}
      ></button>
    `;
  });

  const roles = ROLES.map(([valor, titulo, texto]) => {
    const activo = ctx.rol === valor;

    return `
      <button type="button" class="rol" data-accion="rol" data-valor="${valor}" aria-pressed="${activo}">
        <strong>${titulo}</strong>
        <span>${texto}</span>
      </button>
    `;
  });

  return `
    <main class="inicio perfil">
      ${logo()}
      <h1 class="titulo">Sala ${esc(ctx.codigo)}</h1>
      <form class="formulario" data-formulario="perfil">
        <label for="nombre">Tu nombre</label>
        <input
          id="nombre"
          name="nombre"
          maxlength="20"
          autocomplete="nickname"
          value="${esc(ctx.yo.nombre)}"
          required
        />
        <p class="etiqueta">Tu color</p>
        <div class="muestras">${colores.join('')}</div>
        <p class="etiqueta">Cómo participas</p>
        <div class="roles">${roles.join('')}</div>
        <button class="primario grande" type="submit">Entrar</button>
        <button class="fantasma" type="button" data-accion="volver">Volver</button>
      </form>
    </main>
  `;
}

export function montarInicio(raiz, ctx) {
  const nombre = `inicio-${ctx.pantalla}-${ctx.yo.color}-${ctx.rol}`;

  if (raiz.dataset.vista === nombre) {
    return;
  }

  // Conserva lo escrito al repintar
  const escrito = raiz.querySelector('#nombre')?.value;

  raiz.dataset.vista = nombre;
  raiz.innerHTML = ctx.pantalla === 'perfil' ? perfil(ctx) : portada(ctx);

  if (escrito !== undefined && raiz.querySelector('#nombre')) {
    raiz.querySelector('#nombre').value = escrito;
  }
}
