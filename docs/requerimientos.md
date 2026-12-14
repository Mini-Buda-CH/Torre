# Requerimientos

## Roles

| Rol | Dispositivo | Qué hace |
|-----|-------------|----------|
| Monitor | TV o laptop | Crea la sala, muestra QR y clave, la torre en 3D, el turno, el reto en curso y el resultado. Es el anfitrión: aplica todas las reglas y sortea el azar. |
| Jugador | Celular | Ve la misma torre, elige la ficha en su turno y responde el reto. |

## Torre

1. 18 pisos de 3 fichas. Cada piso va girado respecto al de abajo.
2. La base es el piso 1 y la cima es el piso más alto, aunque esté incompleto.
3. Solo se puede sacar una ficha desde el segundo piso hasta tres pisos abajo de la cima.
4. Cada piso conserva al menos una ficha.
5. La ficha bien sacada sube a la cima. Cuando la cima tiene 3 fichas se abre un piso nuevo.

## Retos

Al tocar una ficha el monitor sortea uno de los retos activos. En el lobby se puede activar o desactivar cada uno; al menos uno queda activo.

1. Multiplicación de un número del 5 al 9 por uno del 11 al 19. Se escribe el resultado. El tiempo se elige al crear la sala: 5, 10, 15 o 20 segundos. Si se acaba, cuenta como error.
2. Volado: el jugador elige cara o cruz y después se lanza la moneda.
3. Dados: el jugador elige par o impar y después se tiran dos dados. Cuenta la suma.

El resultado del volado y de los dados se sortea después de la apuesta y se muestra cuando termina la animación.

## Partida

1. De 2 a 8 jugadores. Se entra con el QR o con la clave de 5 letras.
2. Los turnos siguen el orden de llegada.
3. Acierto: la ficha sube a la cima y pasa el turno.
4. Error con más de 2 jugadores: el jugador sale de la partida y la ficha se queda.
5. Error con 2 jugadores: la torre se derrumba y gana el otro.
6. Si ya no hay ficha válida, sigue la muerte súbita: retos sin ficha hasta que alguien falle.
7. Si un jugador se desconecta y no vuelve en 20 segundos, sale de la partida.
8. Si alguien recarga la página vuelve a su lugar. Si el monitor recarga, la sala se reanuda con la misma clave.

## Pantalla grande

- **Proyector:** abre otra ventana del mismo navegador que solo muestra la partida.
- **Sonido:** se puede apagar desde la barra del monitor.
- La pantalla del monitor y la del proyector no se apagan mientras haya sala.

## Seguridad

La multiplicación viaja en el estado compartido, pero el monitor la muestra a todos al mismo tiempo. El estado solo lleva los dos números, no la respuesta, y el anfitrión vigila el tiempo. Un jugador con herramientas de desarrollador no ve nada que la pantalla grande no muestre ya. El volado y los dados se sortean después de la apuesta.

## Fuera de alcance

- Física real de la torre.
- Cuentas de usuario o salas persistentes en servidor.
