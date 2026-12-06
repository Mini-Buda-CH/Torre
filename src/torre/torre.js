// Modelo de la torre. Funciones puras: cada piso es un arreglo de 3 fichas presentes o no.

export const PISOS = 18;

export const POR_PISO = 3;

// Pisos libres bajo la cima que no se pueden tocar
const MARGEN_CIMA = 3;

export function crearTorre(pisos = PISOS) {
  return Array.from({ length: pisos }, () => [true, true, true]);
}

export function fichasEn(piso) {
  return piso.filter(Boolean).length;
}

export function cima(torre) {
  return torre.length - 1;
}

export function puedeSacar(torre, piso, pos) {
  const enZona = piso >= 1 && piso <= cima(torre) - MARGEN_CIMA;

  return enZona && torre[piso]?.[pos] === true && fichasEn(torre[piso]) > 1;
}

export function permitidas(torre) {
  const lista = [];

  torre.forEach((piso, indice) => {
    piso.forEach((_, pos) => {
      if (puedeSacar(torre, indice, pos)) {
        lista.push({ piso: indice, pos });
      }
    });
  });

  return lista;
}

// Quita la ficha y la coloca en la cima. Si no se puede, devuelve la misma torre.
export function sacar(torre, piso, pos) {
  if (!puedeSacar(torre, piso, pos)) {
    return torre;
  }

  const nueva = torre.map((fila) => [...fila]);
  const arriba = nueva[cima(nueva)];

  nueva[piso][pos] = false;

  if (fichasEn(arriba) === POR_PISO) {
    nueva.push([true, false, false]);
  } else {
    arriba[arriba.indexOf(false)] = true;
  }

  return nueva;
}
