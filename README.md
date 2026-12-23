# Torre

Torre de bloques multijugador por salas. Una pantalla grande muestra la torre en 3D y cada celular es un jugador: en su turno toca una ficha, acierta una multiplicación y la ficha sube a la cima. Quien falla sale; cuando quedan dos, quien falla tira la torre. Funciona entre navegadores con P2P (WebRTC por PeerJS), sin servidor propio.

## Cómo se juega

1. En la laptop o TV: **Crear sala**. Aparece un QR y una clave de 5 letras. Ahí se eligen los límites inferior y superior de cada número de la multiplicación (del 1 al 99) y el tiempo para responder: 5, 10, 15 o 20 segundos. Con **Proyector** se abre otra ventana que solo muestra la partida, para llevarla a la TV o al proyector.
2. Cada persona escanea el QR (o escribe la clave), pone su nombre y elige color. De 1 a 8 jugadores, por orden de llegada.
3. En su turno, el jugador toca una ficha que brille. Se puede girar la torre arrastrando y acercar con dos dedos, o usar **Elegir de una lista**.
4. Al tocarla sale una multiplicación al azar dentro de esos límites, que hay que contestar antes de que se acabe el tiempo. Sin cambios es un número del 5 al 9 por uno del 11 al 19.
5. Si acierta, la ficha sube a la cima. Si falla con más de dos jugadores, sale de la partida. Si falla con dos, tira la torre y gana el otro. Si juega una sola persona, la partida sigue hasta que falla y tira la torre.

Reglas de la torre: solo se saca desde el segundo piso hasta tres pisos abajo de la cima, y cada piso conserva al menos una ficha. Sin fichas válidas sigue la muerte súbita. Detalle completo en [docs/requerimientos.md](docs/requerimientos.md).

## Tecnologías

- HTML, CSS y JavaScript con módulos nativos. Sin compilación.
- [Three.js](https://threejs.org/) para la torre, [PeerJS](https://peerjs.com/) para la conexión y [qrcode](https://www.npmjs.com/package/qrcode) para el QR, cargados desde jsDelivr con el import map de `index.html`.

## Estructura

```
index.html                 página única
manifest.webmanifest       instalación como app
sw.js                      caché sin conexión
assets/logo/               logos e íconos
src/
  main.js                  une red, reglas, torre y vistas
  partida/partida.js       reglas de la partida (funciones puras)
  torre/torre.js           modelo de la torre (funciones puras)
  torre/escena.js          torre en 3D
  retos/retos.js           sorteo, límites y resultado de la multiplicación
  retos/vista.js           tarjeta del reto y aviso del resultado
  red/red.js               conexión P2P
  sonido/sonido.js         sonidos con Web Audio
  comun/html.js            ayudas de HTML
  inicio/ monitor/ jugador/   una vista por carpeta
  estilos/                 tokens, base, componentes y retos
tests/                     pruebas de las reglas
tests/e2e/                 partida completa en el navegador
docs/                      requerimientos, guía de estilo y auditoría
release/Torre.zip          paquete para el repo público
```

## Licencia

MIT. Ver [LICENSE](LICENSE).
