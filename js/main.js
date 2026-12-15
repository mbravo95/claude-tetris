// Game lifecycle (init, loop, endGame) and startup. Must load last.
'use strict';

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
  resetQuiz();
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

restartBtn.addEventListener('click', init);
showStartScreen();
applyTheme(loadTheme());
applySkin(loadSkin());
