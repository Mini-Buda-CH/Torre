# Requerimientos

## Roles

| Rol | Dispositivo | Qué hace |
|-----|-------------|----------|
| Monitor | TV o laptop | Crea la sala, muestra QR y clave, la torre en 3D, el turno, el reto en curso y el resultado. Es el anfitrión: aplica todas las reglas y sortea los números. |
| Jugador | Celular | Ve la misma torre, elige la ficha en su turno y responde el reto. |

## Torre

1. 18 pisos de 3 fichas. Cada piso va girado respecto al de abajo.
2. La base es el piso 1 y la cima es el piso más alto, aunque esté incompleto.
3. Solo se puede sacar una ficha desde el segundo piso hasta tres pisos abajo de la cima.
4. Cada piso conserva al menos una ficha.
5. La ficha bien sacada sube a la cima. Cuando la cima tiene 3 fichas se abre un piso nuevo.

## Reto

Al tocar una ficha el monitor sortea una multiplicación y el jugador escribe el resultado.

1. En el lobby se elige el límite inferior y superior de cada número, del 1 al 99. Al crear la sala son 5 a 9 para el número 1 y 11 a 19 para el número 2.
2. Si un límite cruza al otro, el otro toma el mismo valor.
3. El tiempo se elige en el lobby: 5, 10, 15 o 20 segundos. Si se acaba, cuenta como error.
4. Los límites y el tiempo se conservan en otra ronda.

## Partida

1. De 1 a 8 jugadores. Se entra con el QR o con la clave de 5 letras.
2. Los turnos siguen el orden de llegada.
3. Acierto: la ficha sube a la cima y pasa el turno.
4. Error con más de 2 jugadores: el jugador sale de la partida y la ficha se queda.
5. Error con 2 jugadores: la torre se derrumba y gana el otro. Con una sola persona, la torre se derrumba y la partida termina sin ganador.
6. Si ya no hay ficha válida, sigue la muerte súbita: retos sin ficha hasta que alguien falle.
7. Si un jugador se desconecta y no vuelve en 20 segundos, sale de la partida.
8. Si alguien recarga la página vuelve a su lugar. Si el monitor recarga, la sala se reanuda con la misma clave.

## Pantalla grande

- **Sala de espera del monitor:** dos tarjetas como en la Lotería. A la izquierda nombre, QR, clave y enlace; a la derecha jugadores, ajustes, Proyector e Iniciar.
- **Proyector:** abre otra ventana del mismo navegador que solo muestra la partida. En la sala de espera se ven el QR y la clave en grande, el enlace y quién ha entrado.
- **Sonido:** se puede apagar desde la barra del monitor.
- La pantalla del monitor y la del proyector no se apagan mientras haya sala.

## Seguridad

La multiplicación viaja en el estado compartido, pero el monitor la muestra a todos al mismo tiempo. El estado solo lleva los dos números, no la respuesta, y el anfitrión vigila el tiempo. Un jugador con herramientas de desarrollador no ve nada que la pantalla grande no muestre ya.

## Fuera de alcance

- Física real de la torre.
- Cuentas de usuario o salas persistentes en servidor.
