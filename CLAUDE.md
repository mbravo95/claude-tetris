# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Qué es

Tetris jugable en HTML5 Canvas + JavaScript vanilla. Proyecto educativo / de práctica. Sin dependencias, sin `package.json`, sin bundler, sin linter. Las pruebas viven en `tests/` y tampoco necesitan dependencias. El README (en español) documenta controles, puntuación y constantes ajustables: no duplicarlo acá.

## Correr

No hay build. Servir la carpeta y abrir `http://localhost:8000`:

    python3 -m http.server 8000

(También funciona abrir `index.html` directamente.) Para verificar cambios correr la suite: `python3 tests/run.py` (Chrome headless, tarda ~15 s, sale con código ≠ 0 si algo falla) o abrir `http://localhost:8000/tests/` con el servidor levantado. Además conviene jugar un rato en el navegador.

## Pruebas

- `tests/index.html` es el runner: por cada prueba abre un `<iframe>` nuevo con el `index.html` real (estado limpio) e inyecta `harness.js` + `<área>.test.js`. Las pruebas comparten el scope global con los scripts del juego, así que llaman a sus funciones y leen sus variables (`board`, `current`, `score`…) directamente. Necesita http (no anda por `file://`).
- Nada se simula: las teclas son `KeyboardEvent` reales sobre `document`, los botones se pulsan con `.click()` y los récords usan el `localStorage` real (el runner guarda y restaura las claves `tetris-*`). Lo único fijado es el tiempo (`tick(ms)` llama al `loop()` real con timestamps controlados y cancela el rAF) y el azar (`setRandom(...)` reemplaza `Math.random`: 0.5 → pieza S, 0.2 → O, 0 → tuerca).
- Archivos: `board` (reglas, líneas, niveles, tuerca, game over), `powers`, `abilities` (energía y las 5 primeras habilidades), `quiz` (la 6ª: el quiz), `records`, `ui` (pausa, menús, tema, skins, dibujo en canvas). Helpers en `harness.js`: `startGame`, `press`, `tick`, `setBoard`/`boardRows` (tablero en texto), `spawnPiece`, `clearLinesWithI(n)`, `fillEnergy`, `playToGameOver`, `loadGame`.
- Los valores esperados están escritos a mano (ej. 2 líneas en nivel 3 = 900 + caída), no recalculados con la fórmula del juego. Al agregar una prueba, mantener ese criterio.
- `tests/run.py` corre Chrome en tiempo real (no `--virtual-time-budget`: congela `requestAnimationFrame`) y recibe el resultado por un POST a `/__report`.

## Arquitectura

- El código vive en `js/`, dividido en 9 scripts clásicos (no módulos ES, para que siga andando por `file://`) que comparten el scope global y se cargan desde `index.html` en este orden: `config.js` (constantes, refs al DOM por id, `let` de estado), `board.js` (`collide`, rotación, `clearLines`, `lockPiece`, `spawn`), `powers.js` (power-ups), `abilities.js` (energía, `ABILITIES`, menú de habilidades), `quiz.js` (`QUIZ_QUESTIONS` y la lógica del quiz), `render.js` (skins, `COLORS`/`SKINS`, `draw*`, HUD, `applySkin`), `records.js` (récords en `localStorage`), `ui.js` (menús, pausa, tema, listener `keydown` y listeners de botones) y `main.js` (`init`, `loop`, `endGame` y el arranque). **Orden de carga**: lo que se ejecuta al cargar (constantes, `SKINS`, `ABILITIES`, `addEventListener`, arranque) solo puede referirse a lo definido en archivos anteriores; por eso el listener `restartBtn → init` está en `main.js` y el arranque (`showStartScreen()`…) va al final. Cada archivo lleva `'use strict'`. Todo el estado del juego vive en variables globales `let` (`board`, `current`, `next`, `score`, `lines`, `level`, `paused`, `gameOver`, `lastTime`, `dropAccum`, `dropInterval`, `animId`, más `queue` —cola de piezas, `queue[0]` es el NEXT—, `energy`, `hold`, `lastSnapshot`, `previewLeft`, `slowLeft`, `menuOpen`, `combo`, `maxCombo`, y `quizOpen`/`quizLeft`/`quizQuestion`/`quizAnimId`/`quizResultLeft`/`quizLast`) que `init()` reinicia (el quiz vía `resetQuiz()`); el botón Reiniciar llama a `init()`. Al cargar la página se llama a `showStartScreen()` (overlay con título TETRIS, tabla de récords y botón Jugar; deja `gameOver = true` hasta que se pulsa Jugar).
- Modelo: `board` es una matriz `ROWS × COLS` donde `0` = vacío y `1–13` = tipo de pieza. Ese mismo número indexa `PIECES` (forma) y `COLORS` (color), con el índice 0 en `null`. Agregar o cambiar una pieza implica tocar ambos arrays y el `* 7` de `randomPiece()`. Los 9–13 son power-ups (`POWER_TYPES`, bloque 1×1): `lockPiece()` los consume con `applyPower()` en lugar de `merge()`; `clearLines()` activa `pendingPower` cada `POWER_EVERY` líneas y `spawn()` lo convierte en el próximo `next`. Congelar usa `freezeLeft` (ms), descontado en `loop()`. El 8 es la tuerca (`NUT_TYPE`): queda fuera del `* 7` del sorteo: `randomPiece()` la devuelve con probabilidad `NUT_CHANCE` (nunca dos seguidas, vía el parámetro `allowNut`).
- `collide(shape, x, y)` es el único chequeo de validez; movimientos, rotación (`tryRotate` con kicks `[0,-1,1,-2,2]`), ghost y caída lo usan.
- Ciclo: `loop()` (requestAnimationFrame) acumula `dt` y baja la pieza cada `dropInterval` ms; al no poder bajar → `lockPiece()` = `merge()` → `clearLines()` → `spawn()`. `spawn()` llama a `endGame()` si la pieza nueva ya colisiona.
- Habilidades de energía: `clearLines()` carga `energy`; con la barra llena la tecla E abre `#ability-menu` (dentro de `#overlay`, pausa vía `menuOpen`) y `ABILITIES[i]` define `available()`/`use()`. `lockPiece()` guarda `lastSnapshot` para Deshacer. Ralentizar (`slowLeft`) y Congelar (`freezeLeft`) se descuentan en `loop()`. La 6ª habilidad es el quiz: `useAbility()` gasta la energía pero no cierra el menú mientras `quizOpen`; como el rAF del juego está cancelado, el quiz usa su propio rAF (`quizFrame` → `quizTick(dt)`, que las pruebas llaman directo), solo responden las teclas 1–4 (`handleMenuKey`) y `finishQuiz()` reanuda con `closeAbilityMenu()` y fija `inputLockUntil`. `ABILITIES` referencia `startQuiz` con una función flecha porque `quiz.js` carga después de `abilities.js`.
- Récords: `RECORDS_KEY` (`tetris-records`) en `localStorage` guarda `{scores: [{name, score, level, lines, date}] (Top 5), bestCombo, maxLines}`; `loadRecords()` valida y migra una vez la clave vieja `tetris-scores`. `endGame()` actualiza mejor combo / máx. líneas y, si el puntaje entra al Top 5, crea `pendingEntry` y muestra `#name-form`; `commitEntry()` lo guarda (también se llama desde `init()` si se reinicia sin guardar). `renderRecords()` pinta `#records-list` (overlay) y `#scores-list` (menú 🏆); `openScores()`/`closeScores()` usan `#scores-menu` (flag `scoresOpen`). Botones `.records-reset` borran todo con confirmación en dos clics. Combo = locks consecutivos que limpian línea (`clearLines()`), incluido en `takeSnapshot()`.
- Skins: `SKINS` mapea `retro|neon|pastel|pixel` a `{colors, drawCell}`; `drawBlock()` delega en `skin.drawCell` (el ícono de power-up es común). `applySkin()` guarda `SKIN_KEY` en `localStorage`, fija `data-skin` en `<html>` (variables CSS en `style.css`) y llama a `redrawAll()`, que redibuja a mano porque el rAF está cancelado en pausa/game over. Es un eje independiente del tema claro/oscuro.
- Menú de pausa: `P`/`Esc` alternan pausa (`togglePause`); el overlay ofrece Reanudar, Reiniciar, Ver controles (`#controls-menu`, flag `controlsOpen`, bloquea teclas y `togglePause`) y `#start-level` (`startLevel`, 1–10, lo usan `init()` y `clearLines()` vía `dropIntervalFor()`). Tras reanudar, `inputLockUntil` ignora las teclas de juego `RESUME_LOCK_MS` ms.
- Pausa y game over cancelan el rAF vía `animId` y reutilizan el mismo overlay (`#overlay`, clase `.hidden`).

## Acoplamientos a tener en cuenta

- `js/config.js` toma por id los elementos de `index.html` (`board`, `next-canvas`, `score`, `lines`, `level`, `freeze-badge`, `slow-badge`, `queue-canvas`, `queue-section`, `hold-canvas`, `energy-bar`, `energy-fill`, `energy-hint`, `ability-menu`, `ability-cancel`, `.ability-btn` (6 botones, orden = `ABILITIES`), `quiz-menu`, `quiz-question`, `quiz-timer`, `quiz-result`, `.quiz-option` (4 botones), `overlay-box`, `overlay`, `overlay-title`, `overlay-score`, `restart-btn`, `resume-btn`, `scores-btn`, `scores-open`, `scores-menu`, `scores-list`, `scores-stats`, `scores-close`, `combo`, `name-form`, `name-msg`, `player-name`, `records-box`, `records-list`, `records-stats`, `.records-reset`, `controls-open`, `controls-menu`, `controls-close`, `start-level`, `skin-select`). Renombrar un id exige cambiar `index.html` y `js/config.js`.
- El tamaño del `<canvas id="board">` (300×600) debe ser `COLS*BLOCK × ROWS*BLOCK`; `#next-canvas` (120×120) asume una grilla de 4×4 con celdas de 30 px (`NB` en `drawNext`).

## Convenciones

- Identificadores y comentarios en inglés; textos de UI y README en español (`lang="es"`).
- Constantes en `UPPER_SNAKE_CASE`, funciones en `camelCase`, 2 espacios, comillas simples.
- Rama principal: `main`.
