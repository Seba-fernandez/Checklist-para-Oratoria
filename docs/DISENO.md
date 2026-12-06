# Sistema de diseño — 演説術 (Checklist de Oratoria)

Fuente única de verdad. Todo agente que toque UI lo sigue al pie de la letra.

## Dirección: cozy, hogareño, oriental
Como una mesa de madera a la tarde, con té y papel washi: cálido, tranquilo, acogedor.
Papel crema cálido, tinta marrón-negra, un solo acento terracota-bermellón. Luz suave como de lámpara.
Nada de tarjetas con fondo ni líneas largas decorativas: la estructura sale de tipografía, aire y composición.
Composición **centrada sobre un eje vertical** (eco del logo 演説術), no todo alineado a la izquierda.
Listas y párrafos largos: columna centrada (máx. 34–38ch), con el texto de cada fila alineado a la izquierda dentro de esa columna para que se lea bien.

## Navegación: por pantallas, nunca scroll largo
La app es una secuencia de pantallas de `100vh` (`100dvh` donde exista). La rueda, el swipe, las flechas y los botones pasan de una pantalla a otra con una transición; el documento no scrollea. Ninguna pantalla es un scroll largo: el resultado y las fuentes van a varias columnas en pantallas anchas (≥ 1200 × 760) y se reparten en pantallas consecutivas en las angostas. Si algo no entra (320 × 568), la pantalla scrollea por dentro y, al llegar al borde, el gesto pasa a la siguiente o la anterior.
Abajo de cada pantalla, "Siguiente · <pantalla>" dice adónde lleva; en desktop, un mapa de marcas por grupo (Bienvenida / Evaluación / Cierre) permite saltar.
"Tu recorrido" (prácticas guardadas) no es una pantalla: es una pestaña de papel en el borde (izquierda en desktop, arriba a la izquierda en mobile) que se despliega al apuntarla o tocarla y se cierra solo con ×, Esc o la pestaña.

## Tokens (`src/index.css` en `:root`; en CSS de componentes `var(--x, fallback)` con el fallback exacto)
| Token | Valor |
|---|---|
| `--paper` | `#f5ede1` (fondo, siempre liso: nunca degradés del alto del documento) |
| `--paper-deep` | `#ecdfcd` (superficies suaves, hovers) |
| `--ink` | `#2e2621` |
| `--ink-soft` | `#5f534a` |
| `--muted` | `#6f6257` |
| `--hairline` | `rgb(46 38 33 / 12%)` |
| `--vermilion` | `#b04e37` (acento único) |
| `--vermilion-deep` | `#8e3c29` |
| `--moss` | `#6b7a52` (marcado/progreso) |
| `--luz` | `rgb(255 214 160 / 22%)` (resplandor cálido de lámpara) |
| `--font-texto` | `"Fraunces", Georgia, serif` — UNA sola familia para títulos y texto (variable: `opsz`, `SOFT` 100, `WONK` 0), nunca italic |
| `--font-kanji` | `"Shippori Mincho", "Hiragino Mincho ProN", "Yu Mincho", serif` |
| `--radio` | `14px` (botones y campos redondeados, suaves) |
| `--ease-tinta` | `cubic-bezier(.16, 1, .3, 1)` — entradas |
| `--ease-papel` | `cubic-bezier(.76, 0, .24, 1)` — cambios de pantalla |
| `--ease-suave` | `cubic-bezier(.4, 0, .2, 1)` — hovers |

Tipografía: cuerpo mínimo `1.0625rem` (17px), interlineado 1.6; títulos `font-weight: 400–500`, `font-variation-settings: "SOFT" 100, "opsz" 72`; versalitas/kicker en Fraunces 600 con tracking `.14em` y tamaño ≥ .75rem.
Ambiente: una capa fija del tamaño de la pantalla (nunca del documento) con el resplandor `--luz` arriba al centro y un grano de papel estático ≤ 4% de opacidad.

## Movimiento (60 fps)
- Solo `transform`, `opacity`, `stroke-dashoffset`, `clip-path`. `filter: blur` solo en textos chicos y entradas ≤ 600 ms.
- Cambio de pantalla: 800–1000 ms `--ease-papel`; según la dirección (bajar = sube, subir = baja).
- Reveal de textos: títulos palabra por palabra desde una máscara (sube desde abajo de su línea, 1000 ms `--ease-tinta`, escalonado 45 ms); párrafos y listas por línea/ítem (escalonado 60–80 ms). Se disparan cuando la pantalla se activa, y se reinician al volver a ella.
- Hovers 220–320 ms `--ease-suave`, solo bajo `@media (hover: hover)`.
- `prefers-reduced-motion`: cambios de pantalla y reveals como fundidos ≤ 250 ms, sin desplazamientos.

## Interacción
- Sin tap highlight azul; `:focus-visible` = anillo 2px `--vermilion` 55% offset 3px.
- Controles ≥ 44×44 px. Teclado: ↓/PageDown/Espacio siguiente, ↑/PageUp anterior, Inicio/Fin (no dentro de campos de texto).

## Voz
Rioplatense (vos), cálida, simple, frases cortas, género neutro. Sin muletillas de IA.
