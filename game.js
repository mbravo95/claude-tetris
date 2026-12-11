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

const NEON_COLORS = [
  null,
  '#00f0ff', // I
  '#fff200', // O
  '#d500f9', // T
  '#39ff14', // S
  '#ff1744', // Z
  '#2979ff', // J
  '#ff9100', // L
  '#b0bec5', // Nut
  '#ff3d00', // Bomb
  '#ffea00', // Lightning
  '#ff4081', // Tint
  '#c6a15b', // Gravity
  '#18ffff', // Freeze
];

const PASTEL_COLORS = [
  null,
  '#b5ead7', // I
  '#fff1ba', // O
  '#d7bde2', // T
  '#c7f0bd', // S
  '#ffb3ba', // Z
  '#bad7ff', // J
  '#ffd6a5', // L
  '#d0d9de', // Nut
  '#ff9aa2', // Bomb
  '#fdfd96', // Lightning
  '#f8bbd9', // Tint
  '#d9c2b0', // Gravity
  '#b3e5fc', // Freeze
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
const POWER_EVERY = 5;        // a power-up is offered every N lines
const POWER_BLOCK_SCORE = 10; // points * level per block destroyed by a power-up
const FREEZE_MS = 5000;       // duration of the freeze power-up

const ENERGY_MAX = 100;
const ENERGY_PER_LINES = [0, 10, 25, 40, 60]; // energy gained by clearing 1, 2, 3 or 4 lines at once
const QUEUE_SIZE = 5;       // pieces kept in the queue (NEXT + 4 more)
const PREVIEW_PIECES = 5;   // how many spawns the "see next 5" ability lasts
const SLOW_MS = 10000;      // duration of the slow-time ability
const SLOW_FACTOR = 2;      // drop interval multiplier while slowed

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
const resumeBtn = document.getElementById('resume-btn');
const themeBtn = document.getElementById('theme-btn');
const challengeBadge = document.getElementById('challenge-badge');
const freezeBadge = document.getElementById('freeze-badge');
const slowBadge = document.getElementById('slow-badge');
const queueCanvas = document.getElementById('queue-canvas');
const queueCtx = queueCanvas.getContext('2d');
const queueSection = document.getElementById('queue-section');
const holdCanvas = document.getElementById('hold-canvas');
const holdCtx = holdCanvas.getContext('2d');
const energyBar = document.getElementById('energy-bar');
const energyFill = document.getElementById('energy-fill');
const energyHint = document.getElementById('energy-hint');
const overlayBox = document.getElementById('overlay-box');
const abilityMenu = document.getElementById('ability-menu');
const abilityCancel = document.getElementById('ability-cancel');
const scoresBtn = document.getElementById('scores-btn');
const scoresOpenBtn = document.getElementById('scores-open');
const scoresMenu = document.getElementById('scores-menu');
const scoresList = document.getElementById('scores-list');
const scoresStats = document.getElementById('scores-stats');
const scoresClose = document.getElementById('scores-close');
const comboEl = document.getElementById('combo');
const nameForm = document.getElementById('name-form');
const nameInput = document.getElementById('player-name');
const nameMsg = document.getElementById('name-msg');
const recordsBox = document.getElementById('records-box');
const recordsList = document.getElementById('records-list');
const recordsStats = document.getElementById('records-stats');
const resetBtns = document.querySelectorAll('.records-reset');
const abilityButtons = document.querySelectorAll('.ability-btn');
const controlsOpenBtn = document.getElementById('controls-open');
const controlsMenu = document.getElementById('controls-menu');
const controlsClose = document.getElementById('controls-close');
const startLevelSelect = document.getElementById('start-level');
const skinSelect = document.getElementById('skin-select');

const THEME_KEY = 'tetris-theme';
const SKIN_KEY = 'tetris-skin';
const OLD_SCORES_KEY = 'tetris-scores'; // legacy anonymous top 10, migrated once
const RECORDS_KEY = 'tetris-records';
const NAME_KEY = 'tetris-player-name';
const MAX_RECORDS = 5;
const MAX_NAME_LEN = 12;
const DEFAULT_NAME = 'Jugador';
const MAX_START_LEVEL = 10;
const RESUME_LOCK_MS = 250;
let gridColor = '#22222e';

let board, current, queue, score, lines, level, paused, gameOver, lastTime, dropAccum, dropInterval, animId, pendingPower, freezeLeft;
let scoresOpen = false;
let combo = 0, maxCombo = 0;     // consecutive locks that cleared lines (current / best of this game)
let pendingEntry = null;         // qualifying record waiting for the player's name
let lastSavedDate = null;        // date key of the record to highlight
let newBestCombo = false, newMaxLines = false;
let resetTimer = null;
let controlsOpen = false;
let startLevel = 1;              // level used by the next init(); changed from the pause menu
let inputLockUntil = 0;          // game keys ignored until this timestamp (after resuming)
let energy, previewLeft, slowLeft, lastSnapshot, hold, menuOpen;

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
    energy = Math.min(ENERGY_MAX, energy + (ENERGY_PER_LINES[cleared] || 0));
    updateEnergyBar();
    level = startLevel + Math.floor(lines / 10);
    dropInterval = dropIntervalFor(level);
    combo++;
    maxCombo = Math.max(maxCombo, combo);
    updateHUD();
  } else {
    combo = 0;
    updateHUD();
  }
}

function dropIntervalFor(lvl) {
  return Math.max(100, 1000 - (lvl - 1) * 90);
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
  takeSnapshot();
  if (current.type === NUT_TYPE) score += NUT_BONUS * level;
  if (isPower(current.type)) applyPower(current);
  else merge();
  clearLines();
  spawn();
}

function refillQueue() {
  while (queue.length < QUEUE_SIZE) {
    const last = queue.length ? queue[queue.length - 1] : current;
    queue.push(randomPiece(!last || last.type !== NUT_TYPE)); // never two nuts in a row
  }
}

function spawn() {
  current = queue.shift();
  if (pendingPower) {
    queue.unshift(randomPower());
    pendingPower = false;
  }
  refillQueue();
  if (previewLeft > 0) previewLeft--;
  if (collide(current.shape, current.x, current.y)) {
    endGame();
    return;
  }
  drawNext();
  drawQueue();
}

// ---- Energy abilities ----
function updateEnergyBar() {
  const full = energy >= ENERGY_MAX;
  energyFill.style.width = `${(energy / ENERGY_MAX) * 100}%`;
  energyBar.classList.toggle('full', full);
  energyHint.classList.toggle('hidden', !full);
}

function updateSlowBadge() {
  slowBadge.classList.toggle('hidden', slowLeft <= 0);
  if (slowLeft > 0) slowBadge.textContent = `🐢 ${(slowLeft / 1000).toFixed(1)}s`;
}

// Draws a shape centered inside the pixel box (bx, by, bw, bh) with cells of `size` px.
function drawShapeIn(context, shape, bx, by, bw, bh, size) {
  let minR = Infinity, maxR = -1, minC = Infinity, maxC = -1;
  for (let r = 0; r < shape.length; r++)
    for (let c = 0; c < shape[r].length; c++)
      if (shape[r][c]) {
        minR = Math.min(minR, r); maxR = Math.max(maxR, r);
        minC = Math.min(minC, c); maxC = Math.max(maxC, c);
      }
  if (maxR < 0) return;
  const px = Math.round(bx + (bw - (maxC - minC + 1) * size) / 2);
  const py = Math.round(by + (bh - (maxR - minR + 1) * size) / 2);
  for (let r = minR; r <= maxR; r++)
    for (let c = minC; c <= maxC; c++)
      drawBlock(context, (px / size) + (c - minC), (py / size) + (r - minR), shape[r][c], size);
}

function drawQueue() {
  const visible = previewLeft > 0 && !gameOver;
  queueSection.classList.toggle('hidden', !visible);
  queueCtx.clearRect(0, 0, queueCanvas.width, queueCanvas.height);
  if (!visible) return;
  const SLOT = queueCanvas.height / (QUEUE_SIZE - 1);
  for (let i = 1; i < QUEUE_SIZE; i++)
    drawShapeIn(queueCtx, queue[i].shape, 0, (i - 1) * SLOT, queueCanvas.width, SLOT, 15);
}

function drawHold() {
  holdCtx.clearRect(0, 0, holdCanvas.width, holdCanvas.height);
  if (hold !== null)
    drawShapeIn(holdCtx, PIECES[hold], 0, 0, holdCanvas.width, holdCanvas.height, 15);
}

function takeSnapshot() {
  lastSnapshot = {
    board: board.map(row => [...row]),
    type: current.type,
    queue: queue.slice(), // queued pieces are never mutated
    score, lines, level, dropInterval, pendingPower, freezeLeft, previewLeft, hold,
    combo, maxCombo,
  };
}

function abilityPreview() {
  previewLeft = PREVIEW_PIECES;
  drawQueue();
  return true;
}

function abilitySwap() {
  const types = [1, 2, 3, 4, 5, 6, 7].filter(t => t !== current.type);
  const piece = createPiece(types[Math.floor(Math.random() * types.length)]);
  if (collide(piece.shape, piece.x, piece.y)) {
    piece.x = current.x;
    piece.y = current.y;
    if (collide(piece.shape, piece.x, piece.y)) return false; // no room: keep the energy
  }
  current = piece;
  return true;
}

function abilitySlow() {
  slowLeft = SLOW_MS;
  updateSlowBadge();
  return true;
}

function abilityUndo() {
  const s = lastSnapshot;
  if (!s) return false;
  board = s.board;
  score = s.score; lines = s.lines; level = s.level;
  combo = s.combo; maxCombo = s.maxCombo;
  dropInterval = s.dropInterval;
  pendingPower = s.pendingPower;
  freezeLeft = s.freezeLeft;
  previewLeft = s.previewLeft;
  hold = s.hold;
  queue = s.queue;
  current = createPiece(s.type);
  lastSnapshot = null;
  dropAccum = 0;
  updateHUD();
  updateFreezeBadge();
  drawNext();
  drawQueue();
  drawHold();
  return true;
}

function abilityHold() {
  hold = current.type;
  spawn(); // the next piece in the queue takes over
  drawHold();
  return true;
}

// Takes the held piece back for free: it becomes the current piece and the
// current one returns to the front of the queue.
function releaseHold() {
  if (hold === null) return;
  const piece = createPiece(hold);
  if (collide(piece.shape, piece.x, piece.y)) return;
  queue.unshift(createPiece(current.type));
  current = piece;
  hold = null;
  drawNext();
  drawQueue();
  drawHold();
}

const ABILITIES = [
  { available: () => true, use: abilityPreview },
  { available: () => true, use: abilitySwap },
  { available: () => true, use: abilitySlow },
  { available: () => lastSnapshot !== null, use: abilityUndo },
  { available: () => hold === null && !isPower(current.type), use: abilityHold },
];

function openAbilityMenu() {
  if (gameOver || paused || menuOpen || energy < ENERGY_MAX) return;
  menuOpen = true;
  cancelAnimationFrame(animId);
  abilityButtons.forEach((btn, i) => { btn.disabled = !ABILITIES[i].available(); });
  overlayBox.classList.add('hidden');
  abilityMenu.classList.remove('hidden');
  overlay.classList.remove('hidden');
}

function closeAbilityMenu() {
  menuOpen = false;
  abilityMenu.classList.add('hidden');
  overlayBox.classList.remove('hidden');
  overlay.classList.add('hidden');
  lastTime = performance.now();
  loop(lastTime);
}

function useAbility(i) {
  const ability = ABILITIES[i];
  if (!menuOpen || !ability || !ability.available()) return;
  if (ability.use() === false) return;
  if (gameOver) return; // the ability ended the game (hold spawned onto a full board)
  energy = 0;
  updateEnergyBar();
  updateHUD();
  closeAbilityMenu();
}

function updateHUD() {
  scoreEl.textContent = score.toLocaleString();
  linesEl.textContent = lines;
  levelEl.textContent = level;
  comboEl.textContent = combo;
}

// ---- Skins: each drawCell paints one block at pixel (px, py) of `size` px ----
function drawCellRetro(context, px, py, size, color) {
  context.fillStyle = color;
  context.fillRect(px + 1, py + 1, size - 2, size - 2);
  context.fillStyle = 'rgba(255,255,255,0.12)';
  context.fillRect(px + 1, py + 1, size - 2, 4);
}

function drawCellNeon(context, px, py, size, color) {
  const m = Math.max(2, size * 0.1);
  context.fillStyle = 'rgba(0,0,0,0.85)';
  context.fillRect(px + m, py + m, size - 2 * m, size - 2 * m);
  context.shadowColor = color;
  context.shadowBlur = size * 0.6;
  context.strokeStyle = color;
  context.lineWidth = Math.max(1.5, size * 0.07);
  context.strokeRect(px + m, py + m, size - 2 * m, size - 2 * m);
  context.fillStyle = color;
  context.globalAlpha *= 0.25;
  context.fillRect(px + m, py + m, size - 2 * m, size - 2 * m);
  context.globalAlpha /= 0.25;
  context.shadowBlur = 0;
  context.shadowColor = 'transparent';
}

function roundRectPath(context, x, y, w, h, r) {
  context.beginPath();
  context.moveTo(x + r, y);
  context.lineTo(x + w - r, y);
  context.quadraticCurveTo(x + w, y, x + w, y + r);
  context.lineTo(x + w, y + h - r);
  context.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  context.lineTo(x + r, y + h);
  context.quadraticCurveTo(x, y + h, x, y + h - r);
  context.lineTo(x, y + r);
  context.quadraticCurveTo(x, y, x + r, y);
  context.closePath();
}

function drawCellPastel(context, px, py, size, color) {
  const r = size * 0.28;
  roundRectPath(context, px + 1.5, py + 1.5, size - 3, size - 3, r);
  context.fillStyle = color;
  context.fill();
  roundRectPath(context, px + size * 0.2, py + 3, size * 0.6, size * 0.18, size * 0.09);
  context.fillStyle = 'rgba(255,255,255,0.45)';
  context.fill();
}

function drawCellPixel(context, px, py, size, color) {
  const p = Math.max(1, Math.floor(size / 6));
  const x = px + 1, y = py + 1, w = size - 2;
  context.fillStyle = color;
  context.fillRect(x, y, w, w);
  // checkerboard texture
  context.fillStyle = 'rgba(0,0,0,0.12)';
  for (let i = 1; i < 5; i++)
    for (let j = 1; j < 5; j++)
      if ((i + j) % 2 === 0) context.fillRect(x + i * p, y + j * p, p, p);
  // bevel: light top/left, dark bottom/right
  context.fillStyle = 'rgba(255,255,255,0.45)';
  context.fillRect(x, y, w, p);
  context.fillRect(x, y, p, w);
  context.fillStyle = 'rgba(0,0,0,0.4)';
  context.fillRect(x, y + w - p, w, p);
  context.fillRect(x + w - p, y, p, w);
}

const SKINS = {
  retro: { colors: COLORS, drawCell: drawCellRetro },
  neon: { colors: NEON_COLORS, drawCell: drawCellNeon },
  pastel: { colors: PASTEL_COLORS, drawCell: drawCellPastel },
  pixel: { colors: COLORS, drawCell: drawCellPixel },
};
let skin = SKINS.retro;

function drawBlock(context, x, y, colorIndex, size, alpha) {
  if (!colorIndex) return;
  context.globalAlpha = alpha ?? 1;
  skin.drawCell(context, x * size, y * size, size, skin.colors[colorIndex]);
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
  const challenge = !gameOver && queue[0].type === NUT_TYPE;
  const power = !gameOver && isPower(queue[0].type);
  challengeBadge.classList.toggle('hidden', !(challenge || power));
  challengeBadge.textContent = power ? `¡${POWER_NAMES[queue[0].type]}!` : '¡RETO!';
  nextCanvas.classList.toggle('challenge', challenge || power);
  if (gameOver) return; // game ended: show an empty preview
  const shape = queue[0].shape;
  const offX = Math.floor((4 - shape[0].length) / 2);
  const offY = Math.floor((4 - shape.length) / 2);
  for (let r = 0; r < shape.length; r++)
    for (let c = 0; c < shape[r].length; c++)
      drawBlock(nextCtx, offX + c, offY + r, shape[r][c], NB);
}

// ---- Records (top 5 with player names, best combo, max lines) ----
function emptyRecords() {
  return { scores: [], bestCombo: 0, maxLines: 0 };
}

function validEntry(s) {
  return s && typeof s.name === 'string' && Number.isFinite(s.score) && Number.isFinite(s.level)
    && Number.isFinite(s.lines) && typeof s.date === 'string';
}

// One-time import of the legacy anonymous top 10 (no name, no lines)
function migrateOldScores() {
  const rec = emptyRecords();
  try {
    const old = JSON.parse(localStorage.getItem(OLD_SCORES_KEY));
    if (!Array.isArray(old)) return rec;
    rec.scores = old
      .filter(s => s && Number.isFinite(s.score) && Number.isFinite(s.level) && typeof s.date === 'string')
      .map(s => ({ name: '—', score: s.score, level: s.level, lines: 0, date: s.date }))
      .sort((a, b) => b.score - a.score)
      .slice(0, MAX_RECORDS);
    writeRecords(rec);
    localStorage.removeItem(OLD_SCORES_KEY);
  } catch (e) { /* storage unavailable or corrupt */ }
  return rec;
}

function loadRecords() {
  try {
    const raw = localStorage.getItem(RECORDS_KEY);
    if (raw === null) return migrateOldScores();
    const data = JSON.parse(raw);
    if (!data || !Array.isArray(data.scores)) return emptyRecords();
    return {
      scores: data.scores.filter(validEntry).slice(0, MAX_RECORDS),
      bestCombo: Number.isFinite(data.bestCombo) ? data.bestCombo : 0,
      maxLines: Number.isFinite(data.maxLines) ? data.maxLines : 0,
    };
  } catch (e) {
    return emptyRecords();
  }
}

function writeRecords(rec) {
  try { localStorage.setItem(RECORDS_KEY, JSON.stringify(rec)); } catch (e) { /* storage unavailable */ }
}

function savedName() {
  try { return localStorage.getItem(NAME_KEY) || ''; } catch (e) { return ''; }
}

// Fills a list + stats line. While a name is pending, the new entry is previewed at its rank.
function renderRecords(listEl, statsEl) {
  const rec = loadRecords();
  const rows = rec.scores.slice();
  if (pendingEntry) {
    const at = rows.filter(s => s.score >= pendingEntry.score).length;
    rows.splice(at, 0, { name: '…', ...pendingEntry });
  }
  listEl.textContent = '';
  if (rows.length === 0) {
    const li = document.createElement('li');
    li.className = 'scores-empty';
    li.textContent = 'Todavía no hay récords';
    listEl.appendChild(li);
  }
  rows.slice(0, MAX_RECORDS).forEach(s => {
    const li = document.createElement('li');
    const highlight = (pendingEntry && s.date === pendingEntry.date) || (lastSavedDate && s.date === lastSavedDate);
    if (highlight) li.className = 'scores-current';
    li.textContent = `${s.name} — ${s.score.toLocaleString()} · Nv ${s.level} · ${s.lines} lín.`;
    listEl.appendChild(li);
  });
  statsEl.textContent = `Mejor combo: x${rec.bestCombo}${newBestCombo ? ' ¡Nuevo!' : ''}`
    + ` · Máx. líneas: ${rec.maxLines}${newMaxLines ? ' ¡Nuevo!' : ''}`;
}

function refreshRecordsViews() {
  renderRecords(recordsList, recordsStats);
  renderRecords(scoresList, scoresStats);
}

function showRecordsBox() {
  recordsBox.classList.remove('hidden');
  refreshRecordsViews();
}

// Stores the pending entry with the typed name (called on submit or when restarting)
function commitEntry(rawName) {
  if (!pendingEntry) return;
  const name = rawName.trim().slice(0, MAX_NAME_LEN) || DEFAULT_NAME;
  const entry = { name, ...pendingEntry };
  pendingEntry = null;
  const rec = loadRecords();
  rec.scores.push(entry);
  rec.scores.sort((a, b) => b.score - a.score); // stable: ties keep the older record first
  rec.scores.length = Math.min(rec.scores.length, MAX_RECORDS);
  writeRecords(rec);
  lastSavedDate = entry.date;
  try { localStorage.setItem(NAME_KEY, name); } catch (e) { /* storage unavailable */ }
  nameForm.classList.add('hidden');
  refreshRecordsViews();
}

function disarmReset(btn) {
  delete btn.dataset.armed;
  btn.textContent = 'Borrar récords';
}

function resetRecords() {
  try { localStorage.removeItem(RECORDS_KEY); } catch (e) { /* storage unavailable */ }
  pendingEntry = null;
  lastSavedDate = null;
  newBestCombo = false;
  newMaxLines = false;
  nameForm.classList.add('hidden');
  refreshRecordsViews();
}

function openScores() {
  if (scoresOpen || controlsOpen || menuOpen) return;
  if (!gameOver && !paused) togglePause();
  scoresOpen = true;
  refreshRecordsViews();
  overlayBox.classList.add('hidden');
  scoresMenu.classList.remove('hidden');
}

function closeScores() {
  if (!scoresOpen) return;
  scoresOpen = false;
  scoresMenu.classList.add('hidden');
  overlayBox.classList.remove('hidden');
}

function openControls() {
  if (controlsOpen || scoresOpen || menuOpen) return;
  if (!gameOver && !paused) togglePause();
  controlsOpen = true;
  overlayBox.classList.add('hidden');
  controlsMenu.classList.remove('hidden');
}

function closeControls() {
  if (!controlsOpen) return;
  controlsOpen = false;
  controlsMenu.classList.add('hidden');
  overlayBox.classList.remove('hidden');
}

function endGame() {
  gameOver = true;
  cancelAnimationFrame(animId);
  menuOpen = false;
  abilityMenu.classList.add('hidden');
  overlayBox.classList.remove('hidden');
  drawNext(); // clears the preview because gameOver is set
  drawQueue();
  overlayTitle.textContent = 'GAME OVER';
  overlayScore.textContent = `Puntuación: ${score.toLocaleString()}`;
  resumeBtn.classList.add('hidden');

  const rec = loadRecords();
  newBestCombo = maxCombo > rec.bestCombo;
  newMaxLines = lines > rec.maxLines;
  if (newBestCombo) rec.bestCombo = maxCombo;
  if (newMaxLines) rec.maxLines = lines;
  writeRecords(rec);

  lastSavedDate = null;
  pendingEntry = null;
  nameForm.classList.add('hidden');
  if (score > 0) {
    const rank = rec.scores.filter(s => s.score >= score).length;
    if (rank < MAX_RECORDS) {
      pendingEntry = { score, level, lines, date: new Date().toISOString() };
      nameMsg.textContent = `¡Entraste al Top ${MAX_RECORDS}! Puesto #${rank + 1}`;
      nameInput.value = savedName();
      nameForm.classList.remove('hidden');
    }
  }
  showRecordsBox();
  overlay.classList.remove('hidden');
  if (pendingEntry) {
    nameInput.focus();
    nameInput.select();
  }
}

// Initial screen: shows the records table before the first game
function showStartScreen() {
  init();
  cancelAnimationFrame(animId);
  gameOver = true; // blocks keys and pause until the player presses Jugar
  drawNext();
  drawQueue();
  overlayTitle.textContent = 'TETRIS';
  overlayTitle.classList.add('start');
  overlayScore.textContent = '';
  restartBtn.textContent = 'Jugar';
  showRecordsBox();
  overlay.classList.remove('hidden');
}

function togglePause() {
  if (gameOver || menuOpen || scoresOpen || controlsOpen) return;
  paused = !paused;
  if (!paused) {
    overlay.classList.add('hidden');
    inputLockUntil = performance.now() + RESUME_LOCK_MS;
    lastTime = performance.now();
    loop(lastTime);
  } else {
    cancelAnimationFrame(animId);
    overlayTitle.textContent = 'PAUSA';
    startLevelSelect.value = String(startLevel);
    overlayScore.textContent = '';
    resumeBtn.classList.remove('hidden');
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
  if (slowLeft > 0) {
    slowLeft = Math.max(0, slowLeft - dt);
    updateSlowBadge();
  }
  if (freezeLeft > 0) {
    freezeLeft = Math.max(0, freezeLeft - dt);
    dropAccum = 0; // gravity is suspended while frozen
    updateFreezeBadge();
  } else {
    dropAccum += dt;
  }
  if (dropAccum >= dropInterval * (slowLeft > 0 ? SLOW_FACTOR : 1)) {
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
  commitEntry(nameInput.value); // restarting with an unsaved record keeps it
  board = createBoard();
  score = 0;
  lines = 0;
  level = startLevel;
  combo = 0;
  maxCombo = 0;
  newBestCombo = false;
  newMaxLines = false;
  lastSavedDate = null;
  nameForm.classList.add('hidden');
  recordsBox.classList.add('hidden');
  overlayTitle.classList.remove('start');
  restartBtn.textContent = 'Reiniciar';
  paused = false;
  gameOver = false;
  dropInterval = dropIntervalFor(level);
  dropAccum = 0;
  pendingPower = false;
  freezeLeft = 0;
  slowLeft = 0;
  energy = 0;
  previewLeft = 0;
  lastSnapshot = null;
  hold = null;
  menuOpen = false;
  scoresOpen = false;
  controlsOpen = false;
  inputLockUntil = 0;
  controlsMenu.classList.add('hidden');
  scoresMenu.classList.add('hidden');
  abilityMenu.classList.add('hidden');
  overlayBox.classList.remove('hidden');
  resumeBtn.classList.add('hidden');
  updateFreezeBadge();
  updateSlowBadge();
  updateEnergyBar();
  drawHold();
  lastTime = performance.now();
  queue = [];
  current = null;
  refillQueue();
  spawn();
  updateHUD();
  overlay.classList.add('hidden');
  cancelAnimationFrame(animId);
  animId = requestAnimationFrame(loop);
}

function handleMenuKey(e) {
  if (e.code === 'Escape' || e.code === 'KeyE') { closeAbilityMenu(); return; }
  const m = /^(?:Digit|Numpad)([1-5])$/.exec(e.code);
  if (m) useAbility(Number(m[1]) - 1);
}

document.addEventListener('keydown', e => {
  if (e.target === nameInput) return; // typing the name: keys never reach the game
  if (scoresOpen) {
    if (e.code === 'Escape') closeScores();
    return;
  }
  if (controlsOpen) {
    if (e.code === 'Escape') closeControls();
    return;
  }
  if (e.code === 'KeyP') { togglePause(); return; }
  if (menuOpen) { handleMenuKey(e); return; }
  if (e.code === 'Escape') { togglePause(); return; }
  if (paused || gameOver) return;
  // block game keys right after resuming (held keys / auto-repeat)
  if (performance.now() < inputLockUntil) return;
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
    case 'KeyE':
      openAbilityMenu();
      break;
    case 'KeyC':
      releaseHold();
      break;
  }
  updateHUD();
});

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem(THEME_KEY, theme); } catch (e) { /* storage unavailable */ }
  themeBtn.textContent = theme === 'light' ? '🌙 Modo oscuro' : '☀ Modo claro';
  redrawAll();
}

function redrawAll() {
  gridColor = getComputedStyle(document.documentElement).getPropertyValue('--grid').trim() || gridColor;
  // redraw manually: the rAF loop is cancelled while paused / game over
  if (board) { draw(); drawNext(); drawQueue(); drawHold(); }
}

function applySkin(name) {
  if (!SKINS[name]) name = 'retro';
  skin = SKINS[name];
  document.documentElement.dataset.skin = name;
  try { localStorage.setItem(SKIN_KEY, name); } catch (e) { /* storage unavailable */ }
  skinSelect.value = name;
  redrawAll();
}

function loadSkin() {
  let saved = null;
  try { saved = localStorage.getItem(SKIN_KEY); } catch (e) { /* ignore */ }
  return SKINS[saved] ? saved : 'retro';
}

function loadTheme() {
  let saved = null;
  try { saved = localStorage.getItem(THEME_KEY); } catch (e) { /* ignore */ }
  return saved === 'light' ? 'light' : 'dark';
}

skinSelect.addEventListener('change', () => {
  applySkin(skinSelect.value);
  skinSelect.blur(); // keep Space / arrows going to the game
});

themeBtn.addEventListener('click', () => {
  applyTheme(document.documentElement.dataset.theme === 'light' ? 'dark' : 'light');
  themeBtn.blur(); // keep Space / arrows going to the game
});

restartBtn.addEventListener('click', init);
[scoresBtn, scoresOpenBtn].forEach(b => b.addEventListener('click', () => {
  openScores();
  b.blur(); // keep keyboard input going to the game
}));
scoresClose.addEventListener('click', () => {
  closeScores();
  scoresClose.blur();
});
controlsOpenBtn.addEventListener('click', () => {
  openControls();
  controlsOpenBtn.blur();
});
controlsClose.addEventListener('click', () => {
  closeControls();
  controlsClose.blur();
});
startLevelSelect.addEventListener('change', () => {
  const n = Number(startLevelSelect.value);
  startLevel = Math.min(MAX_START_LEVEL, Math.max(1, n || 1));
  startLevelSelect.blur(); // keep keyboard input going to the game
});
resumeBtn.addEventListener('click', () => {
  resumeBtn.blur(); // keep Space/Enter from re-triggering the button
  togglePause();
});
nameForm.addEventListener('submit', e => {
  e.preventDefault();
  commitEntry(nameInput.value);
  nameInput.blur();
});
// Two-click reset (no native confirm): the first click arms the button for 3 s
resetBtns.forEach(btn => btn.addEventListener('click', () => {
  if (btn.dataset.armed) {
    clearTimeout(resetTimer);
    resetBtns.forEach(disarmReset);
    resetRecords();
  } else {
    resetBtns.forEach(disarmReset);
    btn.dataset.armed = '1';
    btn.textContent = '¿Seguro? Click de nuevo';
    clearTimeout(resetTimer);
    resetTimer = setTimeout(() => resetBtns.forEach(disarmReset), 3000);
  }
  btn.blur(); // keep keyboard input going to the game
}));
abilityButtons.forEach((btn, i) => btn.addEventListener('click', () => {
  useAbility(i);
  btn.blur(); // keep keyboard input going to the game
}));
abilityCancel.addEventListener('click', () => {
  closeAbilityMenu();
  abilityCancel.blur();
});

showStartScreen();
applyTheme(loadTheme());
applySkin(loadSkin());
