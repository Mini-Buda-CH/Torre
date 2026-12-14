// Torre en 3D con Three.js: dibuja, gira, deja tocar fichas y anima.

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

import { permitidas } from './torre.js';

// Medidas de una ficha
const LARGO = 3;

const ANCHO = 1;

const ALTO = 0.6;

const HUECO = 0.04;

// Colores de la madera, la veta y las luces
const MADERAS = ['#e9c896', '#e2bd87', '#efd3a5', '#dcb47c'];

const VETA = 'rgba(120, 72, 30, 0.22)';

const LUZ_CIELO = '#d7d9ff';

const LUZ_SUELO = '#2a1f5c';

const LUZ_SOL = '#fff1dc';

// Colores del brillo: ficha permitida y ficha bajo el dedo
const BRILLO_PERMITIDA = '#2b2f7a';

const BRILLO_ENCIMA = '#5865f2';

const SIN_BRILLO = '#000000';

// Distancia que asoma la ficha elegida
const ASOMO = 1.1;

// Milisegundos de cada movimiento
const MS = {
  asomar: 320,
  sacar: 320,
  subir: 520,
  cruzar: 420,
  bajar: 260,
};

const reducido = matchMedia('(prefers-reduced-motion: reduce)');

function clave(piso, pos) {
  return `${piso}-${pos}`;
}

function suave(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

// Veta de madera dibujada una sola vez
function crearVeta() {
  const lienzo = document.createElement('canvas');
  const ctx = lienzo.getContext('2d');

  lienzo.width = 256;
  lienzo.height = 64;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = VETA;

  for (let i = 0; i < 14; i++) {
    const y = Math.random() * 64;

    ctx.lineWidth = 0.6 + Math.random() * 1.6;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(80, y + Math.random() * 8 - 4, 170, y + Math.random() * 8 - 4, 256, y);
    ctx.stroke();
  }

  const textura = new THREE.CanvasTexture(lienzo);

  textura.colorSpace = THREE.SRGBColorSpace;

  return textura;
}

// Lugar de una ficha: los pisos pares van a lo largo de x y los impares de z
function lugar(piso, pos) {
  const y = ALTO / 2 + piso * ALTO;
  const desvio = (pos - 1) * (ANCHO + HUECO);
  const par = piso % 2 === 0;

  return {
    x: par ? 0 : desvio,
    y,
    z: par ? desvio : 0,
    giro: par ? 0 : Math.PI / 2,
  };
}

export function crearEscena({ alTocar, etiqueta }) {
  let renderer;

  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch {
    return null;
  }

  const elemento = document.createElement('div');
  const escena = new THREE.Scene();
  const camara = new THREE.PerspectiveCamera(35, 1, 0.1, 200);
  const controles = new OrbitControls(camara, renderer.domElement);
  const rayo = new THREE.Raycaster();
  const puntero = new THREE.Vector2();
  const forma = new RoundedBoxGeometry(LARGO, ALTO * 0.96, ANCHO * 0.96, 2, 0.05);
  const veta = crearVeta();
  const fichas = new Map();
  const reloj = new THREE.Clock();

  let altura = 0;
  let tocables = [];
  let encima = null;
  let inicioToque = null;
  let ultimoVisto = undefined;
  let derrumbe = null;
  let girando = false;
  let pendiente = true;

  elemento.className = 'lienzo';
  elemento.setAttribute('role', 'img');
  elemento.setAttribute('aria-label', etiqueta);
  elemento.append(renderer.domElement);

  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  escena.add(new THREE.HemisphereLight(LUZ_CIELO, LUZ_SUELO, 1.6));

  const sol = new THREE.DirectionalLight(LUZ_SOL, 2.2);

  sol.position.set(8, 20, 10);
  sol.castShadow = true;
  sol.shadow.mapSize.set(1024, 1024);
  sol.shadow.camera.left = -8;
  sol.shadow.camera.right = 8;
  sol.shadow.camera.top = 16;
  sol.shadow.camera.bottom = -4;
  sol.shadow.camera.far = 60;
  escena.add(sol);

  const formaSuelo = new THREE.CircleGeometry(7, 48);
  const sombra = new THREE.ShadowMaterial({ opacity: 0.35 });
  const suelo = new THREE.Mesh(formaSuelo, sombra);

  suelo.rotation.x = -Math.PI / 2;
  suelo.receiveShadow = true;
  escena.add(suelo);

  controles.enablePan = false;
  controles.enableDamping = true;
  controles.minPolarAngle = 0.25;
  controles.maxPolarAngle = 1.5;

  function crearFicha(piso, pos) {
    const material = new THREE.MeshStandardMaterial({
      color: MADERAS[(piso * 3 + pos * 7) % MADERAS.length],
      map: veta,
      roughness: 0.72,
    });

    const malla = new THREE.Mesh(forma, material);
    const destino = lugar(piso, pos);

    malla.castShadow = true;
    malla.receiveShadow = true;
    malla.position.set(destino.x, destino.y, destino.z);
    malla.rotation.y = destino.giro;
    malla.userData = {
      piso,
      pos,
      pasos: [],
    };
    escena.add(malla);

    return malla;
  }

  function quitar(malla) {
    escena.remove(malla);
    malla.material.dispose();
  }

  function vaciar() {
    for (const malla of fichas.values()) {
      quitar(malla);
    }

    fichas.clear();
    derrumbe = null;
  }

  // Lleva la ficha por una serie de puntos
  function mover(malla, pasos) {
    if (reducido.matches) {
      const final = pasos.at(-1);

      malla.position.set(final.x, final.y, final.z);
      malla.rotation.y = final.giro;
      malla.userData.pasos = [];
      return;
    }

    malla.userData.pasos = pasos;
    malla.userData.desde = null;
  }

  function avanzar(malla, ahora) {
    const datos = malla.userData;
    const paso = datos.pasos[0];

    if (!paso) {
      return;
    }

    if (!datos.desde) {
      datos.desde = {
        x: malla.position.x,
        y: malla.position.y,
        z: malla.position.z,
        giro: malla.rotation.y,
        inicio: ahora,
      };
    }

    const t = Math.min(1, (ahora - datos.desde.inicio) / paso.ms);
    const e = suave(t);

    malla.position.set(
      datos.desde.x + (paso.x - datos.desde.x) * e,
      datos.desde.y + (paso.y - datos.desde.y) * e,
      datos.desde.z + (paso.z - datos.desde.z) * e,
    );

    malla.rotation.y = datos.desde.giro + (paso.giro - datos.desde.giro) * e;

    if (t === 1) {
      datos.pasos.shift();
      datos.desde = null;
    }
  }

  // Hacia dónde asoma una ficha: del lado de la cámara
  function asomada(piso, pos, cuanto) {
    const base = lugar(piso, pos);
    const par = piso % 2 === 0;
    const lado = Math.sign(par ? camara.position.x : camara.position.z) || 1;

    return {
      ...base,
      x: base.x + (par ? lado * cuanto : 0),
      z: base.z + (par ? 0 : lado * cuanto),
    };
  }

  function ajustarCamara() {
    const ancho = elemento.clientWidth || 1;
    const alto = elemento.clientHeight || 1;
    const medio = Math.tan(THREE.MathUtils.degToRad(camara.fov / 2));
    const distanciaAlto = (altura * 0.62) / medio;
    const distanciaAncho = (LARGO * 1.1) / (medio * (ancho / alto));
    const distancia = Math.max(distanciaAlto, distanciaAncho) + LARGO;
    const rumbo = camara.position.clone().sub(controles.target);

    if (rumbo.lengthSq() === 0) {
      rumbo.set(1, 0.45, 1.15);
    }

    camara.aspect = ancho / alto;
    camara.updateProjectionMatrix();
    controles.target.set(0, altura / 2, 0);
    camara.position.copy(controles.target).add(rumbo.setLength(distancia));
    controles.minDistance = distancia * 0.45;
    controles.maxDistance = distancia * 1.6;
    controles.update();
  }

  function tamano() {
    const ancho = elemento.clientWidth;
    const alto = elemento.clientHeight;

    if (!ancho || !alto) {
      return;
    }

    renderer.setSize(ancho, alto, false);
    ajustarCamara();
    pendiente = true;
  }

  // Brillo de cada ficha según si se puede tocar
  function brillar(seleccion) {
    for (const malla of fichas.values()) {
      const tocable = tocables.includes(malla);
      const { piso, pos } = malla.userData;
      const elegida = seleccion && piso === seleccion.piso && pos === seleccion.pos;

      let brillo = SIN_BRILLO;

      if (elegida) {
        brillo = seleccion.color;
      } else if (malla === encima) {
        brillo = BRILLO_ENCIMA;
      } else if (tocable) {
        brillo = BRILLO_PERMITIDA;
      }

      malla.material.emissive.set(brillo);
      malla.material.emissiveIntensity = elegida ? 0.55 : 1;
    }

    pendiente = true;

    renderer.domElement.style.cursor = encima ? 'pointer' : '';
  }

  // Vuelo de la ficha acertada: sale, sube y se acomoda en la cima
  function subirFicha(malla, piso, pos) {
    const fuera = asomada(malla.userData.piso, malla.userData.pos, LARGO * 1.15);
    const destino = lugar(piso, pos);
    const cielo = (piso + 3) * ALTO;

    malla.userData.piso = piso;
    malla.userData.pos = pos;

    mover(malla, [
      {
        ...fuera,
        ms: MS.sacar,
      },
      {
        ...fuera,
        y: cielo,
        ms: MS.subir,
      },
      {
        ...destino,
        y: cielo,
        ms: MS.cruzar,
      },
      {
        ...destino,
        ms: MS.bajar,
      },
    ]);
  }

  // Derrumbe con una física sencilla: gravedad, rebote y giro
  function derrumbar() {
    const piezas = [...fichas.values()].map((malla) => {
      const nivel = malla.position.y / Math.max(1, altura);

      return {
        malla,
        vx: (Math.random() - 0.5) * 4 + Math.sign(malla.position.x || Math.random() - 0.5) * 2 * nivel,
        vy: Math.random() * 2,
        vz: (Math.random() - 0.5) * 4 + Math.sign(malla.position.z || Math.random() - 0.5) * 2 * nivel,
        gx: (Math.random() - 0.5) * 6,
        gz: (Math.random() - 0.5) * 6,
        espera: (1 - nivel) * 0.25,
      };
    });

    derrumbe = { piezas, tiempo: 0 };

    if (reducido.matches) {
      for (let i = 0; i < 300; i++) {
        caer(1 / 60);
      }
    }
  }

  function caer(dt) {
    for (const pieza of derrumbe.piezas) {
      const malla = pieza.malla;

      if (pieza.espera > 0) {
        pieza.espera -= dt;
        continue;
      }

      pieza.vy -= 22 * dt;
      malla.position.x += pieza.vx * dt;
      malla.position.y += pieza.vy * dt;
      malla.position.z += pieza.vz * dt;
      malla.rotation.x += pieza.gx * dt;
      malla.rotation.z += pieza.gz * dt;

      if (malla.position.y < ALTO / 2) {
        malla.position.y = ALTO / 2;
        pieza.vy *= -0.25;
        pieza.vx *= 0.7;
        pieza.vz *= 0.7;
        pieza.gx *= 0.6;
        pieza.gz *= 0.6;
      }
    }
  }

  function dibujar() {
    const dt = Math.min(reloj.getDelta(), 0.05);
    const ahora = performance.now();

    let movimiento = false;

    for (const malla of fichas.values()) {
      movimiento ||= malla.userData.pasos.length > 0;
      avanzar(malla, ahora);
    }

    if (derrumbe && !reducido.matches && derrumbe.tiempo < 5) {
      derrumbe.tiempo += dt;
      movimiento = true;
      caer(dt);
    }

    controles.autoRotate = girando && !reducido.matches;
    movimiento ||= controles.update();

    // Sin cambios no se vuelve a dibujar, para cuidar la batería
    if (!movimiento && !pendiente) {
      return;
    }

    pendiente = false;
    renderer.render(escena, camara);
  }

  function tocar(evento) {
    const caja = renderer.domElement.getBoundingClientRect();

    puntero.x = ((evento.clientX - caja.left) / caja.width) * 2 - 1;
    puntero.y = -((evento.clientY - caja.top) / caja.height) * 2 + 1;
    rayo.setFromCamera(puntero, camara);

    return rayo.intersectObjects(tocables, false)[0]?.object ?? null;
  }

  renderer.domElement.addEventListener('pointerdown', (evento) => {
    inicioToque = { x: evento.clientX, y: evento.clientY };
  });

  renderer.domElement.addEventListener('pointercancel', () => {
    inicioToque = null;
  });

  renderer.domElement.addEventListener('pointermove', (evento) => {
    if (evento.pointerType !== 'mouse') {
      return;
    }

    const nueva = tocar(evento);

    if (nueva !== encima) {
      encima = nueva;
      brillar(elemento.seleccion);
    }
  });

  // Un toque sin arrastrar elige la ficha
  renderer.domElement.addEventListener('pointerup', (evento) => {
    if (!inicioToque) {
      return;
    }

    const movido = Math.hypot(evento.clientX - inicioToque.x, evento.clientY - inicioToque.y);

    inicioToque = null;

    if (movido > 8) {
      return;
    }

    const malla = tocar(evento);

    if (malla) {
      alTocar(malla.userData.piso, malla.userData.pos);
    }
  });

  new ResizeObserver(tamano).observe(elemento);
  renderer.setAnimationLoop(dibujar);

  // Pone la escena al día con el estado de la partida
  function actualizar(estado, { seleccionable, colorTurno, girar }) {
    const torre = estado.torre;
    const ultimo = estado.ultimo;
    const reto = estado.reto;
    const nuevaAltura = torre.length * ALTO;

    girando = girar;

    if (derrumbe && !(estado.fase === 'fin' && estado.derrumbe)) {
      vaciar();
    }

    // La ficha acertada vuela en lugar de desaparecer
    let viaje = null;

    const yaPinto = ultimoVisto !== undefined;
    const jugadaNueva = ultimo && ultimo.n !== ultimoVisto;
    const subio = ultimo?.acierto && ultimo.piso !== null;

    if (yaPinto && jugadaNueva && subio) {
      viaje = fichas.get(clave(ultimo.piso, ultimo.pos)) ?? null;
      fichas.delete(clave(ultimo.piso, ultimo.pos));
    }

    ultimoVisto = ultimo?.n ?? null;

    const deseadas = new Set();

    torre.forEach((piso, indice) => {
      piso.forEach((hay, pos) => {
        if (hay) {
          deseadas.add(clave(indice, pos));
        }
      });
    });

    for (const [llave, malla] of fichas) {
      if (!deseadas.has(llave)) {
        quitar(malla);
        fichas.delete(llave);
      }
    }

    for (const llave of deseadas) {
      if (fichas.has(llave)) {
        continue;
      }

      const [piso, pos] = llave.split('-').map(Number);

      if (viaje) {
        fichas.set(llave, viaje);
        subirFicha(viaje, piso, pos);
        viaje = null;
      } else {
        fichas.set(llave, crearFicha(piso, pos));
      }
    }

    if (viaje) {
      quitar(viaje);
    }

    // La ficha elegida asoma mientras dura el reto
    for (const malla of fichas.values()) {
      const { piso, pos, pasos } = malla.userData;
      const elegida = reto && reto.piso === piso && reto.pos === pos;

      if (pasos.length > 0 || derrumbe) {
        continue;
      }

      const destino = elegida ? asomada(piso, pos, ASOMO) : lugar(piso, pos);

      if (malla.position.distanceTo(new THREE.Vector3(destino.x, destino.y, destino.z)) > 0.01) {
        mover(malla, [{ ...destino, ms: MS.asomar }]);
      }
    }

    tocables = [];

    if (seleccionable) {
      tocables = permitidas(torre).map((ficha) => fichas.get(clave(ficha.piso, ficha.pos)));
    }

    if (!tocables.includes(encima)) {
      encima = null;
    }

    elemento.seleccion = null;

    if (reto && reto.piso !== null) {
      elemento.seleccion = {
        piso: reto.piso,
        pos: reto.pos,
        color: colorTurno,
      };
    }
    brillar(elemento.seleccion);

    if (estado.fase === 'fin' && estado.derrumbe && !derrumbe) {
      derrumbar();
    }

    if (nuevaAltura !== altura) {
      altura = nuevaAltura;
      ajustarCamara();
    }

    elemento.setAttribute('aria-label', `${etiqueta}: ${torre.length} pisos`);
  }

  return {
    elemento,
    actualizar,
  };
}
