// Canvas drawing: skins, blocks, board, previews and HUD.
'use strict';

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

let gridColor = '#22222e';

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
