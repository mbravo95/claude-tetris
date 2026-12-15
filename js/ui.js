// Overlay menus, pause, theme and every keyboard / button event listener.
'use strict';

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
quizOptions.forEach((btn, i) => btn.addEventListener('click', () => {
  answerQuiz(i);
  btn.blur(); // keep keyboard input going to the game
}));
abilityCancel.addEventListener('click', () => {
  closeAbilityMenu();
  abilityCancel.blur();
});
