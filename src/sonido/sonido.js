// Sonidos hechos con Web Audio, sin archivos

let contexto = null;

// El navegador solo deja crear el audio después de un toque
function audio() {
  contexto ??= new AudioContext();
  contexto.resume();

  return contexto;
}

function nota(ctx, frecuencia, inicio, duracion) {
  const oscilador = ctx.createOscillator();
  const volumen = ctx.createGain();

  oscilador.type = 'triangle';
  oscilador.frequency.value = frecuencia;
  volumen.gain.setValueAtTime(0.25, inicio);
  volumen.gain.exponentialRampToValueAtTime(0.001, inicio + duracion);

  oscilador.connect(volumen).connect(ctx.destination);
  oscilador.start(inicio);
  oscilador.stop(inicio + duracion);
}

function derrumbe(ctx, inicio) {
  const duracion = 1.2;
  const muestras = ctx.sampleRate * duracion;
  const buffer = ctx.createBuffer(1, muestras, ctx.sampleRate);
  const datos = buffer.getChannelData(0);

  for (let i = 0; i < muestras; i++) {
    datos[i] = Math.random() * 2 - 1;
  }

  const fuente = ctx.createBufferSource();
  const filtro = ctx.createBiquadFilter();
  const volumen = ctx.createGain();

  fuente.buffer = buffer;
  filtro.type = 'lowpass';
  filtro.frequency.value = 500;
  volumen.gain.setValueAtTime(0.6, inicio);
  volumen.gain.exponentialRampToValueAtTime(0.001, inicio + duracion);

  fuente.connect(filtro).connect(volumen).connect(ctx.destination);
  fuente.start(inicio);
}

// Prepara el audio dentro de un clic para que después pueda sonar solo
export function prepararSonido() {
  audio();
}

export function sonar(tipo) {
  const ctx = audio();
  const ahora = ctx.currentTime;

  if (tipo === 'sube') {
    nota(ctx, 660, ahora, 0.12);
    nota(ctx, 990, ahora + 0.1, 0.18);
  } else if (tipo === 'derrumbe') {
    derrumbe(ctx, ahora);
  }
}
