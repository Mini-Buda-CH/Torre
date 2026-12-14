// Retos para sacar una ficha. El azar se recibe para poder probarlo.

export const TIPOS = ['multiplicacion', 'volado', 'dados'];

export const LADOS = ['cara', 'cruz'];

export const PARIDADES = ['par', 'impar'];

function entre(azar, minimo, maximo) {
  return minimo + Math.floor(azar() * (maximo - minimo + 1));
}

export function sortearReto(azar = Math.random, tipos = TIPOS) {
  const tipo = tipos[Math.floor(azar() * tipos.length)];

  if (tipo !== 'multiplicacion') {
    return { tipo };
  }

  return {
    tipo,
    a: entre(azar, 5, 9),
    b: entre(azar, 11, 19),
  };
}

export function respuestaValida(reto, respuesta) {
  if (reto.tipo === 'volado') {
    return LADOS.includes(respuesta);
  }

  if (reto.tipo === 'dados') {
    return PARIDADES.includes(respuesta);
  }

  return /^\d{1,4}$/.test(String(respuesta));
}

// El volado y los dados se tiran aquí, después de la apuesta
export function resolver(reto, respuesta, azar = Math.random) {
  if (reto.tipo === 'volado') {
    const lado = azar() < 0.5 ? 'cara' : 'cruz';

    return {
      acierto: respuesta === lado,
      lado,
    };
  }

  if (reto.tipo === 'dados') {
    const dados = [entre(azar, 1, 6), entre(azar, 1, 6)];
    const paridad = (dados[0] + dados[1]) % 2 === 0 ? 'par' : 'impar';

    return {
      acierto: respuesta === paridad,
      dados,
      paridad,
    };
  }

  const correcta = reto.a * reto.b;

  return {
    acierto: respuesta !== null && Number(respuesta) === correcta,
    correcta,
  };
}
