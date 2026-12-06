# Auditoría de diseño

Revisión de portada, perfil, lobby, partida, retos, resultados y fin contra `docs/DESIGN.md`, a 1280 px (monitor) y 390 px (celular), con las skills ui-ux-pro-max, Hallmark, impeccable y taste-skill.

## Corregido

| Hallazgo | Regla | Cambio |
|----------|-------|--------|
| El campo de respuesta se salía de la tarjeta en celular | ui-ux-pro-max: sin scroll horizontal | Columnas `minmax(0, 1fr)` en tarjeta y mando |
| Varios jugadores con el mismo color | ui-ux-pro-max: no depender de un solo color | El anfitrión asigna el primer color libre |
| Colores literales en el velo y la barra de tiempo | Hallmark 48 | Tokens `--color-velo` y `--color-pista` |
| Relleno de 10 px en el dado | Hallmark 24b: escala de 4 px | `--espacio-3` |
| El lienzo 3D se dibujaba 60 veces por segundo sin cambios | impeccable: rendimiento | Solo dibuja cuando algo se mueve |
| Toque interrumpido podía dejar el gesto a medias | impeccable: gestos táctiles | `pointercancel` limpia el toque |
| Vistas de sala sin `h1` | impeccable: jerarquía de títulos | `h1` oculto en celular y partida; un solo `h1` por pantalla |
| `text-align: left` | impeccable: propiedades lógicas | `text-align: start` |
| El lienzo no decía cómo usarlo | ui-ux-pro-max: canvas con etiqueta | "Torre de fichas. Arrastra para girarla" |
| Hover pegado en celular tras tocar | ui-ux-pro-max: no depender de hover | Hover solo con `@media (hover: hover)` |

## Se mantiene a propósito

| Aviso | Motivo |
|-------|--------|
| Hallmark 2a y taste-skill: degradados | DESIGN.md pide degradado de página y tarjetas con su propio degradado |
| Hallmark 7b: blanco puro | DESIGN.md usa Snow `#FFFFFF` para titulares y texto principal |
| Hallmark 20: sello en comentario | La regla del proyecto pide solo los comentarios necesarios |
| taste-skill: Inter | Es el sustituto que DESIGN.md indica para ABC Ginto |
| taste-skill: borde de 1 px | DESIGN.md pide borde en botones secundarios y fantasma; en el dado separa las caras |
| taste-skill: línea de 1 px | Falso positivo: es la clase `.oculto` para lectores de pantalla |
| Fichas de la torre menores a 44 px en celular | Hay control equivalente: la lista "Elegir de una lista" (WCAG 2.5.8) y se puede acercar con dos dedos |

## Revisado sin cambios

- Titulares en mayúsculas, peso 900 y tracking `-0.01em`; cuerpo Inter 16 px, interlineado 1.5.
- Blurple solo en el botón principal, el foco y la ficha bajo el puntero.
- Radios: botones 12 px, tarjetas 16 px, paneles 24 px, pastillas 104 px. Sin sombras en paneles.
- Cada reto tiene su tarjeta de color: morado multiplicar, cielo volado, verde dados.
- Foco visible, objetivos táctiles de 48 px, movimiento reducido: la torre, la moneda y los dados muestran el resultado sin viaje; la barra de tiempo sigue visible porque informa.
- Iconos en SVG, sin emojis. Sin errores en consola en la prueba de punta a punta.
