// Power-up blocks (bomb, lightning, tint, gravity, freeze) applied when they land.
'use strict';

function isPower(type) {
  return type >= POWER_TYPES[0] && type <= POWER_TYPES[POWER_TYPES.length - 1];
}

function randomPower() {
  return createPiece(POWER_TYPES[Math.floor(Math.random() * POWER_TYPES.length)]);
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

function updateFreezeBadge() {
  freezeBadge.classList.toggle('hidden', freezeLeft <= 0);
  if (freezeLeft > 0) freezeBadge.textContent = `❄ ${(freezeLeft / 1000).toFixed(1)}s`;
}
