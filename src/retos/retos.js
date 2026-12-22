// Reto para sacar una ficha: una multiplicación. El azar se recibe para poder probarlo.

// Valores que acepta cada límite
export const LIMITE_MINIMO = 1;

export const LIMITE_MAXIMO = 99;

// Límite inferior y superior de cada número al crear la sala
export const LIMITES = {
  a: [5, 9],
  b: [11, 19],
};

function entre(azar, [minimo, maximo]) {
  return minimo + Math.floor(azar() * (maximo - minimo + 1));
}

function rangoValido(rango) {
  if (!Array.isArray(rango) || rango.length !== 2 || !rango.every(Number.isInteger)) {
    return false;
  }

  const [minimo, maximo] = rango;

  return minimo >= LIMITE_MINIMO && maximo <= LIMITE_MAXIMO && minimo <= maximo;
}

export function limitesValidos(limites) {
  return rangoValido(limites?.a) && rangoValido(limites?.b);
}

export function sortearReto(azar = Math.random, limites = LIMITES) {
  return {
    a: entre(azar, limites.a),
    b: entre(azar, limites.b),
  };
}

export function respuestaValida(respuesta) {
  return /^\d{1,4}$/.test(String(respuesta));
}

export function resolver(reto, respuesta) {
  const correcta = reto.a * reto.b;

  return {
    acierto: respuesta !== null && Number(respuesta) === correcta,
    correcta,
  };
}
