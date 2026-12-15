# Tetris

Implementación del clásico **Tetris** en JavaScript vanilla, usando HTML5 Canvas y CSS. Sin dependencias externas, sin frameworks, sin proceso de build: solo abrir y jugar.

![Tech](https://img.shields.io/badge/HTML5-Canvas-orange)
![Tech](https://img.shields.io/badge/CSS3-blueviolet)
![Tech](https://img.shields.io/badge/JavaScript-Vanilla-yellow)

---

## Tabla de contenidos

- [Tetris](#tetris)
  - [Tabla de contenidos](#tabla-de-contenidos)
  - [Qué hace el proyecto](#qué-hace-el-proyecto)
  - [Cómo ejecutar el juego](#cómo-ejecutar-el-juego)
    - [Opción 1: abrir el archivo directamente](#opción-1-abrir-el-archivo-directamente)
    - [Opción 2: servidor local (recomendado)](#opción-2-servidor-local-recomendado)
  - [Controles](#controles)
  - [Cómo funciona](#cómo-funciona)
    - [1. `index.html`](#1-indexhtml)
    - [2. `style.css`](#2-stylecss)
    - [3. `js/`](#3-js)
    - [Flujo del juego](#flujo-del-juego)
  - [Tecnologías](#tecnologías)
  - [Estructura del proyecto](#estructura-del-proyecto)
  - [Personalización](#personalización)
  - [Pruebas](#pruebas)
  - [Licencia](#licencia)

---

## Qué hace el proyecto

Es una versión jugable del Tetris clásico con todas las mecánicas que esperarías:

- Tablero de **10 × 20** celdas.
- Las **7 piezas estándar** (I, O, T, S, Z, J, L) con colores diferenciados.
- **Reto de la tuerca**: cada pieza nueva tiene una probabilidad (8 % por defecto, nunca dos seguidas) de ser una tuerca de 3×3 con el centro vacío (aviso «¡RETO!» en NEXT) y da un bonus de puntos al fijarla.
- **Power-ups**: cada 5 líneas la siguiente pieza es un bloque especial de 1×1 (aviso en NEXT) que se consume al aterrizar y aplica su efecto en ese punto:
  - 💣 **Bomba**: destruye el área de 3×3 alrededor.
  - ⚡ **Rayo**: limpia la fila y la columna donde cae.
  - 🎨 **Tinte**: borra todos los bloques del color sobre el que cae.
  - ⬇️ **Gravedad**: compacta los huecos de cada columna.
  - ❄️ **Congelar**: pausa la caída automática durante 5 s.
- **Barra de energía**: se llena al limpiar líneas (10 / 25 / 40 / 60 según 1–4 líneas a la vez). Con la barra llena, **E** pausa el juego y abre un menú (teclas **1–6**, **Esc** cancela). Cada uso vacía la barra:
  1. **Ver siguientes 5**: muestra la cola de piezas durante las próximas 5 piezas.
  2. **Cambiar pieza**: reemplaza la pieza actual por otra estándar al azar.
  3. **Ralentizar 10s**: la caída es el doble de lenta.
  4. **Deshacer colocación**: revierte la última pieza fijada (tablero, puntaje, líneas, cola).
  5. **Reservar pieza**: guarda la pieza actual en HOLD; **C** la recupera gratis (un power-up no se puede reservar).
  6. **Quiz**: pregunta de JavaScript con 4 opciones (teclas **1–4** o clic) y 10 s para responder; el juego sigue pausado. Acertar suma 500 × nivel; fallar o quedarse sin tiempo no suma, y la energía se gasta igual. Mientras está abierto no se puede pausar ni cancelar.
- **Rotación** con _wall kicks_ básicos (pequeños desplazamientos para que la pieza pueda rotar pegada a la pared).
- **Soft drop** (bajada acelerada) y **hard drop** (caída instantánea).
- **Pieza fantasma** (_ghost piece_): muestra dónde aterrizará la pieza actual.
- **Vista previa** de la siguiente pieza.
- **Sistema de puntuación** clásico de Tetris (100 / 300 / 500 / 800 multiplicado por nivel).
- **Niveles** que aumentan cada 10 líneas y aceleran la caída.
- **Menú de pausa** (**P** o **Esc**): Reanudar, Reiniciar, Ver controles y Nivel inicial (1–10, vale para la próxima partida). Mientras está abierto los inputs del juego quedan bloqueados, y tras reanudar se ignoran las teclas ~250 ms para evitar movimientos accidentales. **Game Over** con opción de reinicio.
- **Skins visuales**: selector en el panel derecho (Retro, Neón con *glow*, Pastel con bordes redondeados, Pixel art con textura); se recuerda en `localStorage` y cambia sin recargar.

---

## Cómo ejecutar el juego

No hay nada que instalar ni compilar. Tienes dos opciones:

### Opción 1: abrir el archivo directamente

```bash
open index.html        # macOS
xdg-open index.html    # Linux
start index.html       # Windows
```

### Opción 2: servidor local (recomendado)

Cualquier servidor estático funciona. Algunos ejemplos:

```bash
# Con Python 3
python3 -m http.server 8000

# Con Node.js (npx)
npx serve .

# Con PHP
php -S localhost:8000
```

Después abre `http://localhost:8000` en el navegador.

---

## Controles

| Tecla     | Acción                            |
| --------- | --------------------------------- |
| `←` / `→` | Mover la pieza horizontalmente    |
| `↑` o `X` | Rotar la pieza en sentido horario |
| `↓`       | Soft drop (bajar más rápido)      |
| `Espacio` | Hard drop (caída instantánea)     |
| `P` / `Esc` | Pausar / reanudar               |

Al abrir el juego aparece una pantalla de inicio con la tabla de **récords** (Top 5) y el botón Jugar. Si al terminar la partida tu puntaje entra al Top 5, se pide un nombre (hasta 12 caracteres; Enter o Guardar) y tu fila queda resaltada. La tabla guarda nombre, puntaje, nivel y líneas, y muestra además el **mejor combo** (piezas consecutivas que limpian línea; hay un contador COMBO en el panel) y las **líneas máximas** logradas. Todo se guarda en `localStorage` (clave `tetris-records`; los puntajes viejos de `tetris-scores` se importan una vez). El botón **Borrar récords** (dos clics para confirmar) la vacía. También se puede abrir con **Mejores puntajes** (pausa la partida) o desde el overlay; se cierra con el botón o con Esc.

Debajo de los controles hay un botón para alternar entre modo oscuro (por defecto) y modo claro. La elección se guarda en `localStorage`; las piezas conservan sus colores en ambos temas.

---

## Cómo funciona

El juego se compone de tres archivos que cooperan:

### 1. `index.html`

Define la estructura visual:

- Un `<canvas id="board">` de **300 × 600** píxeles donde se renderiza el tablero.
- Un panel lateral con `SCORE`, `LINES`, `LEVEL`, vista de la siguiente pieza y la lista de controles.
- Un overlay para los estados **PAUSA** y **GAME OVER**.

### 2. `style.css`

Aporta el aspecto visual con estética _dark / retro arcade_: fondo oscuro, tipografía monoespaciada para los marcadores y _backdrop blur_ en los overlays.

### 3. `js/`

Contiene la lógica del juego, dividida en scripts clásicos (sin módulos) que comparten el scope global y se cargan en este orden desde `index.html`: `config.js` (constantes, refs al DOM, estado), `board.js` (reglas del tablero), `powers.js` (power-ups), `abilities.js` (energía y habilidades), `quiz.js` (banco de preguntas y lógica del quiz), `render.js` (skins y dibujo), `records.js` (récords), `ui.js` (menús, teclado y botones) y `main.js` (`init`, `loop`, `endGame` y arranque). A grandes rasgos:

- **Modelo del tablero**: una matriz `ROWS × COLS` donde cada celda guarda `0` (vacía) o un índice de color (1–13) que identifica la pieza (8 = tuerca, 9–13 = power-ups, que nunca se fijan en el tablero).
- **Piezas**: definidas como matrices cuadradas. Para rotar se calcula la transposición + reverso de filas (`rotateCW`).
- **Detección de colisiones** (`collide`): comprueba que ninguna celda de la pieza salga del tablero ni se solape con bloques ya fijados.
- **Wall kicks** (`tryRotate`): si la rotación choca, intenta desplazar la pieza ±1 y ±2 columnas antes de descartar el giro.
- **Game loop** (`loop`): basado en `requestAnimationFrame`, acumula el tiempo transcurrido y baja la pieza una fila cuando se supera `dropInterval`.
- **Limpieza de líneas** (`clearLines`): recorre el tablero de abajo hacia arriba; cada fila completa se elimina y se inserta una vacía en la cima.
- **Puntuación**: usa la tabla clásica `[0, 100, 300, 500, 800]` multiplicada por el nivel actual; el hard drop suma 2 puntos por celda recorrida y el soft drop 1 punto por fila.
- **Nivel y velocidad**: el nivel sube cada 10 líneas; la velocidad de caída se calcula como `max(100, 1000 − (level − 1) × 90)` milisegundos.
- **Ghost piece** (`ghostY`): proyecta la posición final de la pieza actual hacia abajo y la dibuja con `globalAlpha = 0.2`.

### Flujo del juego

```
init()
  ├─ createBoard()                  → matriz vacía
  ├─ next = randomPiece()
  ├─ spawn()                        → mueve next a current y genera nueva next
  └─ requestAnimationFrame(loop)
        ↓
   loop(timestamp)
     ├─ acumula dt
     ├─ si dt ≥ dropInterval → baja la pieza o llama a lockPiece()
     ├─ draw()  (grid + tablero + ghost + pieza actual)
     └─ requestAnimationFrame(loop)

   keydown → mover / rotar / soft-drop / hard-drop / pausa
```

Cuando una pieza recién generada ya colisiona al aparecer (`spawn`), se dispara `endGame()` y se muestra el overlay de **Game Over**.

---

## Tecnologías

- **HTML5** — marcado y dos elementos `<canvas>` (tablero y vista previa).
- **CSS3** — _flexbox_, variables de color, `backdrop-filter` y `box-shadow`.
- **JavaScript (ES6+) vanilla** — `const`/`let`, _arrow functions_, _spread operator_, `Array.from`, _template literals_…
- **Canvas 2D API** — para todo el renderizado del juego.
- **`requestAnimationFrame`** — para el bucle de juego sincronizado con el navegador.

**Sin dependencias.** No hay `package.json`, ni bundler, ni transpilador.

---

## Estructura del proyecto

```
03-tetris/
├── index.html      # Estructura del DOM y canvas
├── style.css       # Estilos del juego (dark theme)
├── README.md
├── tests/          # Pruebas (runner en el navegador + run.py)
└── js/             # Lógica del Tetris, un archivo por responsabilidad
    ├── config.js     # Constantes, refs al DOM y estado global
    ├── board.js      # Piezas, colisiones, líneas, spawn
    ├── powers.js     # Power-ups
    ├── abilities.js  # Energía y habilidades
    ├── quiz.js       # Quiz: preguntas y lógica
    ├── render.js     # Skins y dibujo en canvas
    ├── records.js    # Récords (localStorage)
    ├── ui.js         # Menús, pausa, tema y eventos
    └── main.js       # init, loop, endGame y arranque
```

---

## Personalización

Algunos parámetros fáciles de tunear en `js/config.js` (`COLORS` está en `js/render.js`):

| Constante      | Significado                              | Por defecto           |
| -------------- | ---------------------------------------- | --------------------- |
| `COLS`         | Columnas del tablero                     | `10`                  |
| `ROWS`         | Filas del tablero                        | `20`                  |
| `BLOCK`        | Tamaño en píxeles de cada celda          | `30`                  |
| `COLORS`       | Paleta de colores por tipo de pieza      | 8 colores             |
| `NUT_CHANCE`   | Probabilidad (0–1) de que salga la tuerca | `0.08`               |
| `NUT_BONUS`    | Bonus al fijar la tuerca (× nivel)       | `50`                  |
| `POWER_EVERY`  | Cada cuántas líneas aparece un power-up  | `5`                   |
| `FREEZE_MS`    | Duración del power-up Congelar (ms)      | `5000`                |
| `POWER_BLOCK_SCORE` | Puntos por bloque destruido (× nivel) | `10`                 |
| `ENERGY_MAX`   | Energía necesaria para activar           | `100`                 |
| `ENERGY_PER_LINES` | Energía por 1–4 líneas a la vez      | `[0,10,25,40,60]`     |
| `PREVIEW_PIECES` | Piezas que dura «Ver siguientes 5»     | `5`                   |
| `SLOW_MS` / `SLOW_FACTOR` | Duración y factor de Ralentizar | `10000` / `2`        |
| `QUIZ_MS` / `QUIZ_RESULT_MS` | Tiempo para responder y duración del resultado (ms) | `10000` / `1200` |
| `QUIZ_BONUS_PER_LEVEL` | Puntos por acertar el quiz (× nivel) | `500`              |
| `LINE_SCORES`  | Puntos por 1, 2, 3 o 4 líneas eliminadas | `[0,100,300,500,800]` |
| `dropInterval` | Velocidad inicial de caída en ms         | `1000`                |

> Si cambias `COLS`, `ROWS` o `BLOCK`, recuerda ajustar también `width` y `height` del `<canvas id="board">` en `index.html` para que coincida (`COLS × BLOCK` × `ROWS × BLOCK`).

---

## Pruebas

La suite está en `tests/` y no necesita instalar nada. Carga el `index.html` real en un iframe por prueba y maneja el juego con teclas y clics reales (movimiento, rotación y wall kicks, limpieza de líneas, niveles, power-ups, habilidades de energía y quiz, récords, pausa y menús, tema y skins, dibujo en canvas).

```bash
python3 tests/run.py        # Chrome headless; código de salida ≠ 0 si algo falla
```

O con el servidor local (`python3 -m http.server 8000`) abrir `http://localhost:8000/tests/` y ver el resultado en pantalla.

---

## Licencia

Proyecto de uso libre con fines educativos y de práctica.
