// Transporte P2P con PeerJS. Topología estrella: el monitor es el anfitrión.

import Peer from 'peerjs';

const LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ';

const LARGO_CODIGO = 5;

const ERRORES_RED = ['network', 'server-error', 'socket-error', 'socket-closed'];

// Textos de error de conexión
const TEXTOS = {
  sinServidor: 'Sin conexión con el servidor de enlace. Reintentando',
  ocupado: 'Ese código de sala está ocupado',
};

export function nuevoCodigo() {
  let codigo = '';

  for (let i = 0; i < LARGO_CODIGO; i++) {
    codigo += LETRAS[Math.floor(Math.random() * LETRAS.length)];
  }

  return codigo;
}

export function codigoValido(codigo) {
  return new RegExp(`^[${LETRAS}]{${LARGO_CODIGO}}$`).test(codigo);
}

function idDeSala(codigo) {
  return `torre-ch-${codigo}`;
}

// Para pruebas locales: localStorage torre.peer = 127.0.0.1:9000
function opciones() {
  let local = null;

  try {
    local = localStorage.getItem('torre.peer');
  } catch {
    local = null;
  }

  if (!local) {
    return {};
  }

  const [host, puerto] = local.split(':');

  return {
    host,
    port: Number(puerto || 9000),
    path: '/',
    secure: false,
  };
}

export function abrirSala(codigo, { alAbrir, alMensaje, alCerrar, alError }) {
  const conexiones = new Map();
  let peer = null;
  let reintentos = 0;
  let cerrada = false;

  function iniciar() {
    peer = new Peer(idDeSala(codigo), opciones());

    peer.on('open', () => {
      reintentos = 0;
      alAbrir?.();
    });

    peer.on('connection', (conexion) => {
      conexion.on('open', () => conexiones.set(conexion.connectionId, conexion));
      conexion.on('data', (mensaje) => alMensaje(conexion.connectionId, mensaje));
      conexion.on('error', () => {});

      conexion.on('close', () => {
        conexiones.delete(conexion.connectionId);
        alCerrar(conexion.connectionId);
      });
    });

    peer.on('disconnected', () => {
      if (!cerrada) {
        peer.reconnect();
      }
    });

    peer.on('error', (error) => {
      // Tras recargar, el servidor tarda en soltar el código
      if (error.type === 'unavailable-id' && reintentos < 10) {
        reintentos++;
        peer.destroy();
        setTimeout(iniciar, 1500);
        return;
      }

      if (ERRORES_RED.includes(error.type)) {
        alError?.(TEXTOS.sinServidor);
      } else if (error.type === 'unavailable-id') {
        alError?.(TEXTOS.ocupado);
      }
    });
  }

  iniciar();

  return {
    enviar(clave, mensaje) {
      conexiones.get(clave)?.send(mensaje);
    },

    difundir(mensaje) {
      for (const conexion of conexiones.values()) {
        if (conexion.open) {
          conexion.send(mensaje);
        }
      }
    },

    cerrar() {
      cerrada = true;
      peer.destroy();
    },
  };
}

export function unirse(codigo, { alAbrir, alMensaje, alEstado }) {
  let peer = null;
  let conexion = null;
  let cerrada = false;
  let espera = null;

  function reintentar(ms = 2000) {
    if (cerrada) {
      return;
    }

    clearTimeout(espera);
    espera = setTimeout(conectar, ms);
  }

  function crearPeer() {
    peer = new Peer(opciones());

    peer.on('open', conectar);

    peer.on('disconnected', () => {
      if (!cerrada) {
        peer.reconnect();
      }
    });

    peer.on('error', (error) => {
      alEstado?.(error.type === 'peer-unavailable' ? 'sin-sala' : 'error');
      reintentar(3000);
    });
  }

  function conectar() {
    if (cerrada) {
      return;
    }

    alEstado?.('conectando');

    if (!peer || peer.destroyed) {
      crearPeer();
      return;
    }

    if (!peer.open) {
      return;
    }

    const anterior = conexion;
    const nueva = peer.connect(idDeSala(codigo), { reliable: true });

    conexion = nueva;
    anterior?.close();

    nueva.on('open', () => {
      alEstado?.('ok');
      alAbrir();
    });

    nueva.on('data', alMensaje);

    nueva.on('close', () => {
      if (nueva === conexion) {
        alEstado?.('conectando');
        reintentar();
      }
    });

    // Conexión colgada
    setTimeout(() => {
      if (!nueva.open && nueva === conexion) {
        reintentar(0);
      }
    }, 8000);
  }

  conectar();

  return {
    enviar(mensaje) {
      if (conexion?.open) {
        conexion.send(mensaje);
      }
    },

    cerrar() {
      cerrada = true;
      clearTimeout(espera);
      peer?.destroy();
    },
  };
}
