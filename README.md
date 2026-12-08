# Torre

Torre de bloques multijugador por salas. Una pantalla grande muestra la torre en 3D y cada celular es un jugador: en su turno toca una ficha, acierta un reto y la ficha sube a la cima. Quien falla sale; cuando quedan dos, quien falla tira la torre. Funciona entre navegadores con P2P (WebRTC por PeerJS), sin servidor propio.

## Cómo se juega

1. En la laptop o TV: **Crear sala**. Aparece un QR y una clave de 5 letras. Ahí se eligen los retos que entran en la partida y el tiempo para multiplicar: 5, 10, 15 o 20 segundos.
2. Cada persona escanea el QR (o escribe la clave), pone su nombre y elige color. De 2 a 8 jugadores, por orden de llegada.
3. En su turno, el jugador toca una ficha que brille. Se puede girar la torre arrastrando y acercar con dos dedos, o usar **Elegir de una lista**.
4. Al tocarla sale al azar uno de los retos activos:
   - **Multiplica:** un número del 5 al 9 por uno del 11 al 19, antes de que se acabe el tiempo.
   - **Volado:** cara o cruz.
   - **Dados:** par o impar con la suma de dos dados.
5. Si acierta, la ficha sube a la cima. Si falla con más de dos jugadores, sale de la partida. Si falla con dos, tira la torre y gana el otro.

Reglas de la torre: solo se saca desde el segundo piso hasta tres pisos abajo de la cima, y cada piso conserva al menos una ficha. Sin fichas válidas sigue la muerte súbita. Detalle completo en [docs/requerimientos.md](docs/requerimientos.md).

## Tecnologías

- HTML, CSS y JavaScript con módulos nativos. Sin compilación.
- [Three.js](https://threejs.org/) para la torre, [PeerJS](https://peerjs.com/) para la conexión y [qrcode](https://www.npmjs.com/package/qrcode) para el QR, cargados desde jsDelivr con el import map de `index.html`.
- Pruebas con el corredor nativo de Node (`node --test`).
- Estilo basado en [docs/DESIGN.md](docs/DESIGN.md).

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
  retos/retos.js           sorteo y resultado de los retos
  retos/vista.js           tarjeta del reto, moneda y dados
  red/red.js               conexión P2P
  comun/html.js            ayudas de HTML
  inicio/ monitor/ jugador/   una vista por carpeta
  estilos/                 tokens, base, componentes y retos
tests/                     pruebas de las reglas
docs/                      requerimientos, guía de estilo y auditoría
release/Torre.zip          paquete para el repo público
```

## Desarrollo

Requiere Node 20 o más y Python 3.

```bash
npm install
```

```bash
npm run dev
```

Abre http://localhost:5173.

```bash
npm test
```

Para probar sin el servidor público de PeerJS, levanta uno local con `npm run peer` y en la consola del navegador escribe `localStorage.setItem('torre.peer', '127.0.0.1:9000')`. Borra esa clave para volver al servidor público.

## Publicar

El paquete para el repo público se genera con:

```bash
npm run zip
```

Crea `release/Torre.zip` con todo lo necesario. Descomprímelo en el repo público y súbelo a `main`.

En GitHub Pages, sin Actions: **Settings, Pages, Build and deployment, Source: Deploy from a branch**, rama `main`, carpeta `/ (root)`. Cada push a `main` queda publicado en uno o dos minutos.

## Fases

| Fase | Estado | Dónde |
|------|--------|-------|
| Requerimientos | Hecho | `docs/requerimientos.md` |
| Diseño | Hecho | `docs/DESIGN.md`, `docs/auditoria-diseno.md`, `src/estilos/tokens.css` |
| Codificación | Hecho | `src/` |
| Prueba | Hecho | `tests/` y prueba de punta a punta con un monitor y tres celulares, también con movimiento reducido |
| Mantenimiento | En curso | Pendientes abajo |

## Pendientes

- [ ] Probar en celulares reales: tamaño de toque de las fichas y rendimiento del 3D en equipos lentos.
- [ ] Prueba de punta a punta automatizada dentro del repo.
- [ ] Sonido opcional al sacar ficha y al derrumbarse la torre.
- [ ] Mantener la pantalla encendida en el monitor (Wake Lock).
- [ ] La multiplicación viaja en el estado compartido; un jugador con herramientas de desarrollador podría verla antes que los demás.

## Licencia

MIT. Ver [LICENSE](LICENSE).
