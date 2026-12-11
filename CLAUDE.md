# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Qué es

Tetris jugable en HTML5 Canvas + JavaScript vanilla. Proyecto educativo / de práctica. Sin dependencias, sin `package.json`, sin bundler, sin tests, sin linter. El README (en español) documenta controles, puntuación y constantes ajustables: no duplicarlo acá.

## Correr

No hay build. Servir la carpeta y abrir `http://localhost:8000`:

    python3 -m http.server 8000

(También funciona abrir `index.html` directamente.) No hay suite de tests: verificar los cambios jugando en el navegador.

## Arquitectura

- `game.js` es un script clásico (no módulo ES) con `'use strict'`, cargado al final de `index.html`. Todo el estado del juego vive en variables globales `let` (`board`, `current`, `next`, `score`, `lines`, `level`, `paused`, `gameOver`, `lastTime`, `dropAccum`, `dropInterval`, `animId`, más `queue` —cola de piezas, `queue[0]` es el NEXT—, `energy`, `hold`, `lastSnapshot`, `previewLeft`, `slowLeft`, `menuOpen`) que `init()` reinicia; el botón Reiniciar llama a `init()`.
- Modelo: `board` es una matriz `ROWS × COLS` donde `0` = vacío y `1–13` = tipo de pieza. Ese mismo número indexa `PIECES` (forma) y `COLORS` (color), con el índice 0 en `null`. Agregar o cambiar una pieza implica tocar ambos arrays y el `* 7` de `randomPiece()`. Los 9–13 son power-ups (`POWER_TYPES`, bloque 1×1): `lockPiece()` los consume con `applyPower()` en lugar de `merge()`; `clearLines()` activa `pendingPower` cada `POWER_EVERY` líneas y `spawn()` lo convierte en el próximo `next`. Congelar usa `freezeLeft` (ms), descontado en `loop()`. El 8 es la tuerca (`NUT_TYPE`): queda fuera del `* 7` del sorteo: `randomPiece()` la devuelve con probabilidad `NUT_CHANCE` (nunca dos seguidas, vía el parámetro `allowNut`).
- `collide(shape, x, y)` es el único chequeo de validez; movimientos, rotación (`tryRotate` con kicks `[0,-1,1,-2,2]`), ghost y caída lo usan.
- Ciclo: `loop()` (requestAnimationFrame) acumula `dt` y baja la pieza cada `dropInterval` ms; al no poder bajar → `lockPiece()` = `merge()` → `clearLines()` → `spawn()`. `spawn()` llama a `endGame()` si la pieza nueva ya colisiona.
- Habilidades de energía: `clearLines()` carga `energy`; con la barra llena la tecla E abre `#ability-menu` (dentro de `#overlay`, pausa vía `menuOpen`) y `ABILITIES[i]` define `available()`/`use()`. `lockPiece()` guarda `lastSnapshot` para Deshacer. Ralentizar (`slowLeft`) y Congelar (`freezeLeft`) se descuentan en `loop()`.
- Top 10: `endGame()` llama a `saveScore()` (clave `SCORES_KEY` en `localStorage`, objetos `{score, level, date}`); `openScores()`/`closeScores()` muestran `#scores-menu` en el overlay (flag `scoresOpen`, bloquea teclas y `togglePause`).
- Skins: `SKINS` mapea `retro|neon|pastel|pixel` a `{colors, drawCell}`; `drawBlock()` delega en `skin.drawCell` (el ícono de power-up es común). `applySkin()` guarda `SKIN_KEY` en `localStorage`, fija `data-skin` en `<html>` (variables CSS en `style.css`) y llama a `redrawAll()`, que redibuja a mano porque el rAF está cancelado en pausa/game over. Es un eje independiente del tema claro/oscuro.
- Pausa y game over cancelan el rAF vía `animId` y reutilizan el mismo overlay (`#overlay`, clase `.hidden`).

## Acoplamientos a tener en cuenta

- `game.js` toma por id los elementos de `index.html` (`board`, `next-canvas`, `score`, `lines`, `level`, `freeze-badge`, `slow-badge`, `queue-canvas`, `queue-section`, `hold-canvas`, `energy-bar`, `energy-fill`, `energy-hint`, `ability-menu`, `ability-cancel`, `.ability-btn` (5 botones, orden = `ABILITIES`), `overlay-box`, `overlay`, `overlay-title`, `overlay-score`, `restart-btn`, `resume-btn`, `scores-btn`, `scores-open`, `scores-menu`, `scores-list`, `scores-close`, `skin-select`). Renombrar un id exige cambiar ambos archivos.
- El tamaño del `<canvas id="board">` (300×600) debe ser `COLS*BLOCK × ROWS*BLOCK`; `#next-canvas` (120×120) asume una grilla de 4×4 con celdas de 30 px (`NB` en `drawNext`).

## Convenciones

- Identificadores y comentarios en inglés; textos de UI y README en español (`lang="es"`).
- Constantes en `UPPER_SNAKE_CASE`, funciones en `camelCase`, 2 espacios, comillas simples.
- Rama principal: `main`.
