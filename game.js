'use strict';

const COLS = 10;
const ROWS = 20;
const BLOCK = 30;

const COLORS = [
  null,
  '#4dd0e1', // I - cyan
  '#ffd54f', // O - yellow
  '#ba68c8', // T - purple
  '#81c784', // S - green
  '#e57373', // Z - red
  '#a8c5e6', // J - pale blue
  '#ffb74d', // L - orange
  '#90a4ae', // Nut - steel grey (challenge piece)
  '#e53935', // Bomb
  '#fdd835', // Lightning
  '#ec407a', // Tint
  '#8d6e63', // Gravity
  '#4fc3f7', // Freeze
];

const PIECES = [
  null,
  [[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]], // I
  [[2,2],[2,2]],                               // O
  [[0,3,0],[3,3,3],[0,0,0]],                  // T
  [[0,4,4],[4,4,0],[0,0,0]],                  // S
  [[5,5,0],[0,5,5],[0,0,0]],                  // Z
  [[6,0,0],[6,6,6],[0,0,0]],                  // J
  [[0,0,7],[7,7,7],[0,0,0]],                  // L
  [[8,8,8],[8,0,8],[8,8,8]],                  // Nut (challenge, not in random draw)
  [[9]],                                       // Bomb
  [[10]],                                      // Lightning
  [[11]],                                      // Tint
  [[12]],                                      // Gravity
  [[13]],                                      // Freeze
];

const NUT_TYPE = 8;
const NUT_CHANCE = 0.08;    // probability (0-1) that a new piece is a nut
const NUT_BONUS = 50;       // points * level when a nut is locked

const POWER_TYPES = [9, 10, 11, 12, 13]; // power-ups: single 1x1 block, consumed on landing
const POWER_NAMES = { 9: 'BOMBA', 10: 'RAYO', 11: 'TINTE', 12: 'GRAVEDAD', 13: 'CONGELAR' };
const POWER_ICONS = { 9: '💣', 10: '⚡', 11: '🎨', 12: '⬇️', 13: '❄️' };
const POWER_EVERY = 1;        // a power-up is offered every N lines
const POWER_BLOCK_SCORE = 10; // points * level per block destroyed by a power-up
const FREEZE_MS = 5000;       // duration of the freeze power-up

const LINE_SCORES = [0, 100, 300, 500, 800];

const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
const nextCanvas = document.getElementById('next-canvas');
const nextCtx = nextCanvas.getContext('2d');
const scoreEl = document.getElementById('score');
const linesEl = document.getElementById('lines');
const levelEl = document.getElementById('level');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayScore = document.getElementById('overlay-score');
const restartBtn = document.getElementById('restart-btn');
const themeBtn = document.getElementById('theme-btn');
const challengeBadge = document.getElementById('challenge-badge');
const freezeBadge = document.getElementById('freeze-badge');

const THEME_KEY = 'tetris-theme';
let gridColor = '#22222e';

let board, current, next, score, lines, level, paused, gameOver, lastTime, dropAccum, dropInterval, animId, pendingPower, freezeLeft;

function createBoard() {
  return Array.from({ length: ROWS }, () => new Array(COLS).fill(0));
}

function randomPiece(allowNut = true) {
  if (allowNut && Math.random() < NUT_CHANCE) return createPiece(NUT_TYPE);
  return createPiece(Math.floor(Math.random() * 7) + 1);
}

function isPower(type) {
  return type >= POWER_TYPES[0] && type <= POWER_TYPES[POWER_TYPES.length - 1];
}

function randomPower() {
  return createPiece(POWER_TYPES[Math.floor(Math.random() * POWER_TYPES.length)]);
}

function createPiece(type) {
  const shape = PIECES[type].map(row => [...row]);
  return { type, shape, x: Math.floor(COLS / 2) - Math.floor(shape[0].length / 2), y: 0 };
}

function collide(shape, ox, oy) {
  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[r].length; c++) {
      if (!shape[r][c]) continue;
      const nx = ox + c;
      const ny = oy + r;
      if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
      if (ny >= 0 && board[ny][nx]) return true;
    }
  }
  return false;
}

function rotateCW(shape) {
  const rows = shape.length, cols = shape[0].length;
  const result = Array.from({ length: cols }, () => new Array(rows).fill(0));
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      result[c][rows - 1 - r] = shape[r][c];
  return result;
}

function tryRotate() {
  const rotated = rotateCW(current.shape);
  const kicks = [0, -1, 1, -2, 2];
  for (const kick of kicks) {
    if (!collide(rotated, current.x + kick, current.y)) {
      current.shape = rotated;
      current.x += kick;
      return;
    }
  }
}

function merge() {
  for (let r = 0; r < current.shape.length; r++)
    for (let c = 0; c < current.shape[r].length; c++)
      if (current.shape[r][c])
        board[current.y + r][current.x + c] = current.shape[r][c];
}

// Power-up effects. Each returns the number of blocks it destroyed.
function bomb(px, py) {
  let n = 0;
  for (let r = py - 1; r <= py + 1; r++)
    for (let c = px - 1; c <= px + 1; c++)
      if (r >= 0 && r < ROWS && c >= 0 && c < COLS && board[r][c]) {
        board[r][c] = 0;
        n++;
      }
  return n;
}

function lightning(px, py) {
  let n = 0;
  for (let r = 0; r < ROWS; r++) {
    if (board[r][px]) { board[r][px] = 0; n++; }
  }
  n += board[py].filter(v => v !== 0).length;
  board.splice(py, 1);
  board.unshift(new Array(COLS).fill(0));
  return n;
}

function tint(px, py) {
  let color = 0;
  if (py + 1 < ROWS) color = board[py + 1][px];
  if (!color) color = board[py][px - 1] || board[py][px + 1] || 0; // landed on the floor
  if (!color) return 0;
  let n = 0;
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++)
      if (board[r][c] === color) { board[r][c] = 0; n++; }
  return n;
}

function gravity() {
  for (let c = 0; c < COLS; c++) {
    let write = ROWS - 1;
    for (let r = ROWS - 1; r >= 0; r--) {
      if (board[r][c]) {
        const v = board[r][c];
        board[r][c] = 0;
        board[write][c] = v;
        write--;
      }
    }
  }
  return 0;
}

function freeze() {
  freezeLeft = FREEZE_MS;
  return 0;
}

function applyPower(piece) {
  const px = piece.x, py = piece.y;
  let destroyed = 0;
  switch (piece.type) {
    case 9: destroyed = bomb(px, py); break;
    case 10: destroyed = lightning(px, py); break;
    case 11: destroyed = tint(px, py); break;
    case 12: destroyed = gravity(); break;
    case 13: destroyed = freeze(); break;
  }
  score += destroyed * POWER_BLOCK_SCORE * level;
  updateHUD();
}

function clearLines() {
  let cleared = 0;
  const prevLines = lines;
  for (let r = ROWS - 1; r >= 0; r--) {
    if (board[r].every(v => v !== 0)) {
      board.splice(r, 1);
      board.unshift(new Array(COLS).fill(0));
      cleared++;
      r++;
    }
  }
  if (cleared) {
    lines += cleared;
    score += (LINE_SCORES[cleared] || 0) * level;
    if (Math.floor(lines / POWER_EVERY) > Math.floor(prevLines / POWER_EVERY)) pendingPower = true;
    level = Math.floor(lines / 10) + 1;
    dropInterval = Math.max(100, 1000 - (level - 1) * 90);
    updateHUD();
  }
}

function ghostY() {
  let gy = current.y;
  while (!collide(current.shape, current.x, gy + 1)) gy++;
  return gy;
}

function hardDrop() {
  const gy = ghostY();
  score += (gy - current.y) * 2;
  current.y = gy;
  lockPiece();
}

function softDrop() {
  if (!collide(current.shape, current.x, current.y + 1)) {
    current.y++;
    score += 1;
    updateHUD();
  } else {
    lockPiece();
  }
}

function lockPiece() {
  if (current.type === NUT_TYPE) score += NUT_BONUS * level;
  if (isPower(current.type)) applyPower(current);
  else merge();
  clearLines();
  spawn();
}

function spawn() {
  current = next;
  if (pendingPower) {
    next = randomPower();
    pendingPower = false;
  } else {
    next = randomPiece(current.type !== NUT_TYPE); // never two nuts in a row
  }
  if (collide(current.shape, current.x, current.y)) {
    endGame();
    return;
  }
  drawNext();
}

function updateHUD() {
  scoreEl.textContent = score.toLocaleString();
  linesEl.textContent = lines;
  levelEl.textContent = level;
}

function drawBlock(context, x, y, colorIndex, size, alpha) {
  if (!colorIndex) return;
  const color = COLORS[colorIndex];
  context.globalAlpha = alpha ?? 1;
  context.fillStyle = color;
  context.fillRect(x * size + 1, y * size + 1, size - 2, size - 2);
  // highlight
  context.fillStyle = 'rgba(255,255,255,0.12)';
  context.fillRect(x * size + 1, y * size + 1, size - 2, 4);
  if (isPower(colorIndex)) {
    context.font = `${Math.floor(size * 0.65)}px sans-serif`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillStyle = '#fff';
    context.fillText(POWER_ICONS[colorIndex], x * size + size / 2, y * size + size / 2 + 1);
  }
  context.globalAlpha = 1;
}

function drawGrid() {
  ctx.strokeStyle = gridColor;
  ctx.lineWidth = 0.5;
  for (let c = 1; c < COLS; c++) {
    ctx.beginPath();
    ctx.moveTo(c * BLOCK, 0);
    ctx.lineTo(c * BLOCK, ROWS * BLOCK);
    ctx.stroke();
  }
  for (let r = 1; r < ROWS; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * BLOCK);
    ctx.lineTo(COLS * BLOCK, r * BLOCK);
    ctx.stroke();
  }
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawGrid();

  // board
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++)
      drawBlock(ctx, c, r, board[r][c], BLOCK);

  // ghost
  const gy = ghostY();
  for (let r = 0; r < current.shape.length; r++)
    for (let c = 0; c < current.shape[r].length; c++)
      if (current.shape[r][c])
        drawBlock(ctx, current.x + c, gy + r, current.shape[r][c], BLOCK, 0.2);

  // current piece
  for (let r = 0; r < current.shape.length; r++)
    for (let c = 0; c < current.shape[r].length; c++)
      drawBlock(ctx, current.x + c, current.y + r, current.shape[r][c], BLOCK);
}

function drawNext() {
  const NB = 30;
  nextCtx.clearRect(0, 0, nextCanvas.width, nextCanvas.height);
  const challenge = !gameOver && next.type === NUT_TYPE;
  const power = !gameOver && isPower(next.type);
  challengeBadge.classList.toggle('hidden', !(challenge || power));
  challengeBadge.textContent = power ? `¡${POWER_NAMES[next.type]}!` : '¡RETO!';
  nextCanvas.classList.toggle('challenge', challenge || power);
  if (gameOver) return; // game ended: show an empty preview
  const shape = next.shape;
  const offX = Math.floor((4 - shape[0].length) / 2);
  const offY = Math.floor((4 - shape.length) / 2);
  for (let r = 0; r < shape.length; r++)
    for (let c = 0; c < shape[r].length; c++)
      drawBlock(nextCtx, offX + c, offY + r, shape[r][c], NB);
}

function endGame() {
  gameOver = true;
  cancelAnimationFrame(animId);
  drawNext(); // clears the preview because gameOver is set
  overlayTitle.textContent = 'GAME OVER';
  overlayScore.textContent = `Puntuación: ${score.toLocaleString()}`;
  overlay.classList.remove('hidden');
}

function togglePause() {
  if (gameOver) return;
  paused = !paused;
  if (!paused) {
    lastTime = performance.now();
    loop(lastTime);
  } else {
    cancelAnimationFrame(animId);
    overlayTitle.textContent = 'PAUSA';
    overlayScore.textContent = '';
    overlay.classList.remove('hidden');
  }
}

function updateFreezeBadge() {
  freezeBadge.classList.toggle('hidden', freezeLeft <= 0);
  if (freezeLeft > 0) freezeBadge.textContent = `❄ ${(freezeLeft / 1000).toFixed(1)}s`;
}

function loop(ts) {
  const dt = ts - lastTime;
  lastTime = ts;
  if (freezeLeft > 0) {
    freezeLeft = Math.max(0, freezeLeft - dt);
    dropAccum = 0; // gravity is suspended while frozen
    updateFreezeBadge();
  } else {
    dropAccum += dt;
  }
  if (dropAccum >= dropInterval) {
    dropAccum = 0;
    if (!collide(current.shape, current.x, current.y + 1)) {
      current.y++;
    } else {
      lockPiece();
    }
  }
  draw();
  // endGame() may have run inside this frame (lockPiece -> spawn); do not reschedule
  if (gameOver) return;
  animId = requestAnimationFrame(loop);
}

function init() {
  board = createBoard();
  score = 0;
  lines = 0;
  level = 1;
  paused = false;
  gameOver = false;
  dropInterval = 1000;
  dropAccum = 0;
  pendingPower = false;
  freezeLeft = 0;
  updateFreezeBadge();
  lastTime = performance.now();
  next = randomPiece();
  spawn();
  updateHUD();
  overlay.classList.add('hidden');
  cancelAnimationFrame(animId);
  animId = requestAnimationFrame(loop);
}

document.addEventListener('keydown', e => {
  if (e.code === 'KeyP') { togglePause(); return; }
  if (paused || gameOver) return;
  switch (e.code) {
    case 'ArrowLeft':
      if (!collide(current.shape, current.x - 1, current.y)) current.x--;
      break;
    case 'ArrowRight':
      if (!collide(current.shape, current.x + 1, current.y)) current.x++;
      break;
    case 'ArrowDown':
      softDrop();
      break;
    case 'ArrowUp':
    case 'KeyX':
      tryRotate();
      break;
    case 'Space':
      e.preventDefault();
      hardDrop();
      break;
  }
  updateHUD();
});

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem(THEME_KEY, theme); } catch (e) { /* storage unavailable */ }
  themeBtn.textContent = theme === 'light' ? '🌙 Modo oscuro' : '☀ Modo claro';
  gridColor = getComputedStyle(document.documentElement).getPropertyValue('--grid').trim() || gridColor;
  // redraw manually: the rAF loop is cancelled while paused / game over
  if (board) { draw(); drawNext(); }
}

function loadTheme() {
  let saved = null;
  try { saved = localStorage.getItem(THEME_KEY); } catch (e) { /* ignore */ }
  return saved === 'light' ? 'light' : 'dark';
}

themeBtn.addEventListener('click', () => {
  applyTheme(document.documentElement.dataset.theme === 'light' ? 'dark' : 'light');
  themeBtn.blur(); // keep Space / arrows going to the game
});

restartBtn.addEventListener('click', init);

init();
applyTheme(loadTheme());
