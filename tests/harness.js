// Test harness, injected into a fresh iframe that holds the real index.html.
// It shares the global scope with the game scripts, so tests call the game's own
// functions and read its own variables. It only adds helpers to drive the game.
'use strict';

const __tests = [];
const __errors = [];
window.addEventListener('error', e => __errors.push(e.message));

function test(name, fn) {
  __tests.push({ name, fn });
}

function __names() {
  return __tests.map(t => t.name);
}

// Runs one test. Uncaught errors raised inside game listeners also fail it.
async function __run(name) {
  const t = __tests.find(x => x.name === name);
  __errors.length = 0;
  setRandom(0.5);
  try {
    await t.fn();
  } catch (e) {
    return { ok: false, error: e && e.stack ? e.stack.split('\n').slice(0, 5).join('\n') : String(e) };
  }
  if (__errors.length) return { ok: false, error: 'Error no capturado en el juego: ' + __errors.join(' | ') };
  return { ok: true };
}

const assert = {
  ok(v, msg) {
    if (!v) throw new Error(msg || `se esperaba un valor verdadero, llegó ${JSON.stringify(v)}`);
  },
  equal(actual, expected, msg) {
    if (actual !== expected) {
      throw new Error(`${msg ? msg + ': ' : ''}esperado ${JSON.stringify(expected)}, llegó ${JSON.stringify(actual)}`);
    }
  },
  deepEqual(actual, expected, msg) {
    const a = JSON.stringify(actual), b = JSON.stringify(expected);
    if (a !== b) throw new Error(`${msg ? msg + ': ' : ''}esperado ${b}, llegó ${a}`);
  },
};

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Fixes Math.random to a sequence (the last value repeats). Math.random is the only
// source of randomness in the game: 0.5 -> piece 4 (S), 0.2 -> piece 2 (O), 0 -> a nut.
function setRandom(...values) {
  let i = 0;
  Math.random = () => values[Math.min(i++, values.length - 1)];
}

// Presses the real "Jugar"/"Reiniciar" button (-> init()) and stops the rAF loop so
// time only moves when the test calls tick().
function startGame() {
  restartBtn.click();
  cancelAnimationFrame(animId);
}

// Sends a real keydown to the document (the game's own listener handles it).
// Freezes the rAF loop afterwards; use pressLive() when the real loop must keep running.
function press(code, target = document) {
  const ev = pressLive(code, target);
  cancelAnimationFrame(animId);
  return ev;
}

function pressLive(code, target = document) {
  const ev = new KeyboardEvent('keydown', { code, bubbles: true, cancelable: true });
  target.dispatchEvent(ev);
  return ev;
}

// Advances the game clock by running one real loop() frame `ms` milliseconds later.
function tick(ms) {
  loop(lastTime + ms);
  cancelAnimationFrame(animId);
}

// Builds the bottom rows of the board from strings (top to bottom, the last string is the
// floor). '.' = empty, digits / a-d = piece type 1-13 (hex).
function setBoard(rows) {
  board = createBoard();
  const top = ROWS - rows.length;
  rows.forEach((line, i) => {
    assert.equal(line.length, COLS, `setBoard: la fila ${i} debe tener ${COLS} columnas`);
    [...line].forEach((ch, c) => { board[top + i][c] = ch === '.' ? 0 : parseInt(ch, 16); });
  });
}

// The bottom `n` rows of the board as strings (same notation as setBoard).
function boardRows(n) {
  return board.slice(ROWS - n).map(row => row.map(v => (v ? v.toString(16) : '.')).join(''));
}

function boardIsEmpty() {
  return board.every(row => row.every(v => v === 0));
}

// Puts a piece of the given type as the current one through the real spawn().
function spawnPiece(type) {
  queue.unshift(createPiece(type));
  spawn();
}

// Plays a real line clear: fills the n bottom rows leaving column 9 empty, then rotates
// a vertical I, moves it to column 9 and hard-drops it with the keyboard.
// Hard drop distance is 16 rows (+32 points).
function clearLinesWithI(n) {
  setBoard(Array(n).fill('111111111.'));
  spawnPiece(1);
  press('ArrowUp');
  for (let i = 0; i < 4; i++) press('ArrowRight');
  press('Space');
}

// 4 lines (+60 energy) then 3 lines (+40 energy): full energy bar, empty board, lines = 7.
function fillEnergy() {
  clearLinesWithI(4);
  clearLinesWithI(3);
}

// Ten O pieces stacked in the same column: the 10th hard drop leaves no room for the
// next spawn, so the game ends with 180 points and no cleared lines.
function playToGameOver() {
  setRandom(0.2);
  startGame();
  for (let i = 0; i < 10; i++) press('Space');
}

function setStartLevel(n) {
  startLevelSelect.value = String(n);
  startLevelSelect.dispatchEvent(new Event('change'));
}

// RGBA of the center of a board cell.
function cellPixel(col, row) {
  return [...ctx.getImageData(col * BLOCK + BLOCK / 2, row * BLOCK + BLOCK / 2, 1, 1).data];
}

function hasPixels(context, w, h) {
  const data = context.getImageData(0, 0, w, h).data;
  for (let i = 3; i < data.length; i += 4) if (data[i] > 0) return true;
  return false;
}

// Loads another copy of the real page (e.g. to check what survives a reload) and
// returns its window; evaluate game globals there with win.eval('name').
function loadGame() {
  return parent.__loadGame();
}
