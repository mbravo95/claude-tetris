// Start screen, pause and resume, menus, start level, theme, skins and canvas drawing.
'use strict';

const html = () => document.documentElement;
const choose = (select, value) => {
  select.value = value;
  select.dispatchEvent(new Event('change'));
};

// ---- Start screen and pause ----

test('pantalla inicial: título TETRIS, récords y botón Jugar, con el juego detenido', () => {
  assert.equal(gameOver, true);
  assert.ok(!overlay.classList.contains('hidden'));
  assert.equal(overlayTitle.textContent, 'TETRIS');
  assert.ok(overlayTitle.classList.contains('start'));
  assert.equal(restartBtn.textContent, 'Jugar');
  assert.ok(!recordsBox.classList.contains('hidden'));
  assert.equal(recordsList.children[0].textContent, 'Todavía no hay récords');
  assert.equal(recordsStats.textContent, 'Mejor combo: x0 · Máx. líneas: 0');
  assert.ok(nameForm.classList.contains('hidden'));
  assert.ok(resumeBtn.classList.contains('hidden'));
});

test('pantalla inicial: las teclas no hacen nada hasta pulsar Jugar', () => {
  const x = current.x;
  press('ArrowLeft');
  press('Space');
  press('KeyP');
  press('Escape');
  assert.equal(current.x, x);
  assert.equal(score, 0);
  assert.equal(paused, false);
  assert.ok(!overlay.classList.contains('hidden'));
});

test('Jugar oculta el overlay, empieza la partida y el botón pasa a Reiniciar', () => {
  restartBtn.click();
  cancelAnimationFrame(animId);
  assert.equal(gameOver, false);
  assert.ok(overlay.classList.contains('hidden'));
  assert.ok(!overlayTitle.classList.contains('start'));
  assert.equal(restartBtn.textContent, 'Reiniciar');
  assert.ok(recordsBox.classList.contains('hidden'));
});

test('el reloj real mueve la pieza con requestAnimationFrame', async () => {
  restartBtn.click(); // no freeze: the real loop runs
  const y = current.y;
  await sleep(1400);
  assert.ok(current.y > y, 'la pieza bajó sola');
  press('KeyP');
});

test('P pausa: muestra PAUSA, detiene el reloj real y P reanuda', async () => {
  restartBtn.click();
  pressLive('KeyP');
  assert.equal(paused, true);
  assert.ok(!overlay.classList.contains('hidden'));
  assert.equal(overlayTitle.textContent, 'PAUSA');
  assert.ok(!resumeBtn.classList.contains('hidden'));
  assert.equal(overlayScore.textContent, '');
  const y = current.y;
  await sleep(1400);
  assert.equal(current.y, y, 'en pausa no cae');
  pressLive('KeyP');
  assert.equal(paused, false);
  assert.ok(overlay.classList.contains('hidden'));
  await sleep(1400);
  assert.ok(current.y > y, 'al reanudar vuelve a caer');
  press('KeyP');
});

test('Esc también pausa y reanuda', () => {
  startGame();
  press('Escape');
  assert.equal(paused, true);
  press('Escape');
  assert.equal(paused, false);
});

test('el botón Reanudar reanuda', () => {
  startGame();
  press('KeyP');
  resumeBtn.click();
  cancelAnimationFrame(animId);
  assert.equal(paused, false);
  assert.ok(overlay.classList.contains('hidden'));
});

test('en pausa las teclas de juego no mueven ni rotan ni dejan caer', () => {
  startGame();
  spawnPiece(3);
  press('KeyP');
  const before = JSON.stringify([current.x, current.y, current.shape]);
  for (const code of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyX', 'Space', 'KeyC', 'KeyE']) press(code);
  assert.equal(JSON.stringify([current.x, current.y, current.shape]), before);
  assert.equal(score, 0);
});

test('tras reanudar las teclas se ignoran 250 ms y luego vuelven', async () => {
  startGame();
  pressLive('KeyP');
  pressLive('KeyP');
  const x = current.x;
  press('ArrowLeft');
  assert.equal(current.x, x, 'la tecla que llega justo al reanudar se ignora');
  await sleep(300);
  press('ArrowLeft');
  assert.equal(current.x, x - 1);
});

test('P y Esc no pausan en game over', () => {
  playToGameOver();
  press('KeyP');
  press('Escape');
  assert.equal(paused, false);
  assert.equal(overlayTitle.textContent, 'GAME OVER');
});

// ---- Menus ----

test('Ver controles: abre el menú, bloquea teclas y Esc vuelve a la pausa', () => {
  startGame();
  press('KeyP');
  controlsOpenBtn.click();
  assert.equal(controlsOpen, true);
  assert.ok(!controlsMenu.classList.contains('hidden'));
  assert.ok(overlayBox.classList.contains('hidden'));
  const x = current.x;
  press('ArrowLeft');
  press('KeyP');
  assert.equal(current.x, x);
  assert.equal(paused, true, 'P no reanuda con el menú de controles abierto');
  press('Escape');
  assert.equal(controlsOpen, false);
  assert.ok(controlsMenu.classList.contains('hidden'));
  assert.ok(!overlayBox.classList.contains('hidden'));
  assert.equal(paused, true, 'sigue la pausa');
});

test('el botón Cerrar cierra el menú de controles', () => {
  startGame();
  press('KeyP');
  controlsOpenBtn.click();
  controlsClose.click();
  assert.equal(controlsOpen, false);
  assert.ok(!overlayBox.classList.contains('hidden'));
});

test('🏆 en plena partida pausa y abre los mejores puntajes; Esc los cierra', () => {
  startGame();
  scoresBtn.click();
  assert.equal(paused, true);
  assert.equal(scoresOpen, true);
  assert.ok(!scoresMenu.classList.contains('hidden'));
  assert.ok(overlayBox.classList.contains('hidden'));
  press('KeyP');
  assert.equal(paused, true, 'P no reanuda con el menú abierto');
  press('Escape');
  assert.equal(scoresOpen, false);
  assert.equal(paused, true);
  assert.equal(overlayTitle.textContent, 'PAUSA');
  press('KeyP');
  assert.equal(paused, false);
});

test('Mejores puntajes desde la pausa y desde el game over no cambian el estado de pausa', () => {
  startGame();
  press('KeyP');
  scoresOpenBtn.click();
  assert.equal(scoresOpen, true);
  scoresClose.click();
  assert.equal(scoresOpen, false);
  assert.equal(paused, true);

  playToGameOver();
  scoresOpenBtn.click();
  assert.equal(scoresOpen, true);
  press('Escape');
  assert.equal(scoresOpen, false);
  assert.equal(paused, false);
  assert.equal(overlayTitle.textContent, 'GAME OVER');
});

test('nivel inicial: se elige en la pausa y rige la próxima partida', () => {
  startGame();
  setStartLevel(5);
  assert.equal(startLevel, 5);
  assert.equal(level, 1, 'la partida en curso no cambia');
  press('KeyP');
  assert.equal(startLevelSelect.value, '5', 'la pausa muestra el nivel elegido');
  restartBtn.click();
  cancelAnimationFrame(animId);
  assert.equal(level, 5);
  assert.equal(levelEl.textContent, '5');
  assert.equal(dropInterval, 640);
});

// ---- Theme and skins ----

test('tema: arranca oscuro, alterna a claro y vuelve', () => {
  assert.equal(html().dataset.theme, 'dark');
  assert.equal(themeBtn.textContent, '☀ Modo claro');
  assert.equal(localStorage.getItem('tetris-theme'), 'dark');
  assert.equal(gridColor, '#22222e');
  themeBtn.click();
  assert.equal(html().dataset.theme, 'light');
  assert.equal(themeBtn.textContent, '🌙 Modo oscuro');
  assert.equal(localStorage.getItem('tetris-theme'), 'light');
  assert.equal(gridColor, '#e3e5ee', 'la grilla toma el color del tema');
  themeBtn.click();
  assert.equal(html().dataset.theme, 'dark');
});

test('tema: el tema guardado se aplica al recargar y uno inválido cae a oscuro', async () => {
  localStorage.setItem('tetris-theme', 'light');
  let win = await loadGame();
  assert.equal(win.document.documentElement.dataset.theme, 'light');
  assert.equal(win.document.getElementById('theme-btn').textContent, '🌙 Modo oscuro');
  localStorage.setItem('tetris-theme', 'azul');
  win = await loadGame();
  assert.equal(win.document.documentElement.dataset.theme, 'dark');
});

test('skin: arranca en Retro y el selector cambia y guarda la elección', () => {
  assert.equal(html().dataset.skin, 'retro');
  assert.equal(skinSelect.value, 'retro');
  assert.equal(localStorage.getItem('tetris-skin'), 'retro');
  for (const name of ['neon', 'pastel', 'pixel', 'retro']) {
    choose(skinSelect, name);
    assert.equal(html().dataset.skin, name);
    assert.equal(localStorage.getItem('tetris-skin'), name);
    assert.ok(skin === SKINS[name], `skin activa ${name}`);
  }
});

test('skin: cambiarla redibuja el tablero con los colores de la skin', () => {
  startGame();
  board[19][0] = 2;
  choose(skinSelect, 'retro');
  assert.deepEqual(cellPixel(0, 19), [255, 213, 79, 255], 'O en Retro: #ffd54f');
  choose(skinSelect, 'pastel');
  assert.deepEqual(cellPixel(0, 19), [255, 241, 186, 255], 'O en Pastel: #fff1ba');
  choose(skinSelect, 'neon');
  assert.ok(cellPixel(0, 19)[3] > 0, 'la celda Neón también se pinta');
  assert.ok(JSON.stringify(cellPixel(0, 19)) !== JSON.stringify([255, 213, 79, 255]), 'Neón no se ve como Retro');
});

test('skin: todas las skins pintan los 13 tipos de bloque', () => {
  startGame();
  for (let c = 0; c < 10; c++) board[19][c] = c + 1;
  for (let c = 0; c < 3; c++) board[18][c] = 11 + c;
  const cells = [...Array(10).keys()].map(c => [c, 19]).concat([[0, 18], [1, 18], [2, 18]]);
  for (const name of ['retro', 'neon', 'pastel', 'pixel']) {
    choose(skinSelect, name);
    for (const [c, r] of cells) assert.ok(cellPixel(c, r)[3] > 0, `${name}: celda (${c},${r}) sin pintar`);
  }
});

test('skin: la guardada se aplica al recargar, junto con el tema, y una inválida cae a Retro', async () => {
  localStorage.setItem('tetris-skin', 'pastel');
  localStorage.setItem('tetris-theme', 'light');
  let win = await loadGame();
  assert.equal(win.document.documentElement.dataset.skin, 'pastel');
  assert.equal(win.document.getElementById('skin-select').value, 'pastel');
  assert.equal(win.document.documentElement.dataset.theme, 'light', 'skin y tema son independientes');
  localStorage.setItem('tetris-skin', 'cubista');
  win = await loadGame();
  assert.equal(win.document.documentElement.dataset.skin, 'retro');
});

// ---- Canvas drawing ----

test('dibujo: la pieza actual y su sombra se pintan en el tablero', () => {
  startGame();
  spawnPiece(2);
  tick(1);
  for (const [c, r] of [[4, 0], [5, 0], [4, 1], [5, 1]])
    assert.deepEqual(cellPixel(c, r), [255, 213, 79, 255], `O en (${c},${r})`);
  const ghost = cellPixel(4, 18);
  assert.ok(ghost[3] > 45 && ghost[3] < 57, `la sombra es translúcida (alfa ${ghost[3]})`);
  assert.equal(cellPixel(0, 10)[3], 0, 'una celda vacía queda transparente');
});

test('dibujo: la pieza fijada queda pintada en el tablero', () => {
  startGame();
  spawnPiece(2);
  press('Space');
  tick(1);
  assert.deepEqual(cellPixel(4, 19), [255, 213, 79, 255]);
  assert.deepEqual(cellPixel(5, 18), [255, 213, 79, 255]);
});

test('dibujo: NEXT muestra la próxima pieza centrada en su grilla de 4x4', () => {
  startGame();
  assert.equal(queue[0].type, 4);
  const at = (x, y) => [...nextCtx.getImageData(x, y, 1, 1).data];
  assert.deepEqual(at(45, 15), [129, 199, 132, 255], 'S: celda (1,0) con #81c784');
  assert.equal(at(15, 15)[3], 0, 'S: celda (0,0) vacía');
  assert.deepEqual(at(15, 45), [129, 199, 132, 255], 'S: celda (0,1)');
});

test('dibujo: la tuerca como próxima pieza enciende el cartel ¡RETO!', () => {
  setRandom(0);
  startGame();
  assert.ok(challengeBadge.classList.contains('hidden'));
  assert.ok(!nextCanvas.classList.contains('challenge'));
  press('Space'); // locks the nut; the next piece in the queue is a nut again
  assert.equal(queue[0].type, 8);
  assert.ok(!challengeBadge.classList.contains('hidden'));
  assert.equal(challengeBadge.textContent, '¡RETO!');
  assert.ok(nextCanvas.classList.contains('challenge'));
  press('Space');
  assert.ok(challengeBadge.classList.contains('hidden'), 'el cartel se apaga cuando la próxima es normal');
});

test('dibujo: en game over el NEXT y la cola quedan vacíos', () => {
  playToGameOver();
  assert.ok(!hasPixels(nextCtx, 120, 120));
  assert.ok(queueSection.classList.contains('hidden'));
  assert.ok(challengeBadge.classList.contains('hidden'));
});

test('dibujo: el power-up se pinta con el color de su tipo', () => {
  startGame();
  spawnPiece(9);
  tick(1);
  const edge = [...ctx.getImageData(5 * 30 + 3, 20, 1, 1).data]; // inside the cell, outside the icon
  assert.deepEqual(edge, [229, 57, 53, 255], 'bomba en Retro: #e53935');
});
