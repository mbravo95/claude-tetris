// Energy bar and the six energy abilities, plus the ability menu.
'use strict';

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
  { available: () => true, use: () => startQuiz() }, // quiz.js loads after this file
];

function openAbilityMenu() {
  if (gameOver || paused || menuOpen || energy < ENERGY_MAX) return;
  menuOpen = true;
  cancelAnimationFrame(animId);
  abilityButtons.forEach((btn, i) => { btn.disabled = !ABILITIES[i] || !ABILITIES[i].available(); });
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
  if (!quizOpen) closeAbilityMenu(); // the quiz keeps the menu open until it finishes
}

function handleMenuKey(e) {
  if (quizOpen) { // only 1-4 answer; Esc, E and the rest are ignored until the quiz ends
    const q = /^(?:Digit|Numpad)([1-4])$/.exec(e.code);
    if (q) answerQuiz(Number(q[1]) - 1);
    return;
  }
  if (e.code === 'Escape' || e.code === 'KeyE') { closeAbilityMenu(); return; }
  const m = /^(?:Digit|Numpad)([1-6])$/.exec(e.code);
  if (m) useAbility(Number(m[1]) - 1);
}
