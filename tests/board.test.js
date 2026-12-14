// Board rules: spawn, movement, rotation, drops, locking, line clears, levels, combo, nut, game over.
'use strict';

const EMPTY_ROW = '..........';

test('arranque: tablero vacío, cola de 5, HUD en cero y overlay oculto', () => {
  startGame();
  assert.equal(board.length, 20);
  assert.ok(board.every(row => row.length === 10 && row.every(v => v === 0)), 'tablero vacío de 20x10');
  assert.equal(queue.length, 5);
  assert.equal(current.y, 0);
  assert.equal(gameOver, false);
  assert.equal(paused, false);
  assert.equal(scoreEl.textContent, '0');
  assert.equal(linesEl.textContent, '0');
  assert.equal(levelEl.textContent, '1');
  assert.equal(comboEl.textContent, '0');
  assert.ok(overlay.classList.contains('hidden'), 'overlay oculto');
});

test('cada pieza aparece arriba y centrada', () => {
  startGame();
  const expectedX = { 1: 3, 2: 4, 3: 4, 4: 4, 5: 4, 6: 4, 7: 4, 8: 4, 9: 5, 13: 5 };
  for (const [type, x] of Object.entries(expectedX)) {
    spawnPiece(Number(type));
    assert.equal(current.type, Number(type));
    assert.equal(current.x, x, `x de la pieza ${type}`);
    assert.equal(current.y, 0, `y de la pieza ${type}`);
  }
});

test('spawn toma la primera de la cola y la repone', () => {
  startGame();
  const first = queue[0];
  press('Space');
  assert.ok(current === first, 'la pieza actual es la que estaba primera en la cola');
  assert.equal(queue.length, 5);
});

test('las flechas mueven la pieza y no la sacan del tablero', () => {
  startGame();
  spawnPiece(2);
  for (let i = 0; i < 6; i++) press('ArrowLeft');
  assert.equal(current.x, 0, 'O pegada a la pared izquierda');
  for (let i = 0; i < 12; i++) press('ArrowRight');
  assert.equal(current.x, 8, 'O pegada a la pared derecha');
  spawnPiece(1);
  for (let i = 0; i < 12; i++) press('ArrowRight');
  assert.equal(current.x, 6, 'I horizontal pegada a la pared derecha');
});

test('una pieza no atraviesa bloques ya fijados al moverse', () => {
  startGame();
  spawnPiece(2);
  board[0][3] = 1;
  board[1][6] = 1;
  press('ArrowLeft');
  assert.equal(current.x, 4, 'bloque a la izquierda');
  press('ArrowRight');
  assert.equal(current.x, 4, 'bloque a la derecha');
});

test('collide: paredes, piso, techo y celdas ocupadas', () => {
  startGame();
  assert.equal(collide([[1]], -1, 0), true, 'pared izquierda');
  assert.equal(collide([[1]], 10, 0), true, 'pared derecha');
  assert.equal(collide([[1]], 0, 20), true, 'bajo el piso');
  assert.equal(collide([[1]], 0, 19), false, 'última fila');
  assert.equal(collide([[1]], 0, -1), false, 'por encima del techo se permite');
  board[5][5] = 1;
  assert.equal(collide([[1]], 5, 5), true, 'celda ocupada');
  assert.equal(collide([[0, 1]], 4, 5), true, 'la celda llena de la forma cae sobre un bloque');
  assert.equal(collide([[0, 1]], -1, 0), false, 'las celdas vacías de la forma se ignoran');
});

test('rotateCW: T y S giran como se espera y cuatro giros vuelven al origen', () => {
  assert.deepEqual(rotateCW(PIECES[3]), [[0, 3, 0], [0, 3, 3], [0, 3, 0]]);
  assert.deepEqual(rotateCW(PIECES[4]), [[0, 4, 0], [0, 4, 4], [0, 0, 4]]);
  assert.deepEqual(rotateCW(PIECES[1]), [[0, 0, 1, 0], [0, 0, 1, 0], [0, 0, 1, 0], [0, 0, 1, 0]]);
  for (let type = 1; type <= 8; type++) {
    let shape = PIECES[type];
    for (let i = 0; i < 4; i++) shape = rotateCW(shape);
    assert.deepEqual(shape, PIECES[type], `pieza ${type}`);
  }
  assert.deepEqual(rotateCW(PIECES[2]), PIECES[2], 'la O no cambia');
});

test('ArrowUp y X rotan la pieza actual', () => {
  startGame();
  spawnPiece(3);
  press('ArrowUp');
  assert.deepEqual(current.shape, [[0, 3, 0], [0, 3, 3], [0, 3, 0]]);
  press('KeyX');
  assert.deepEqual(current.shape, [[0, 0, 0], [3, 3, 3], [0, 3, 0]]);
});

test('wall kick: la I vertical pegada a la derecha se corre al rotar', () => {
  startGame();
  spawnPiece(1);
  press('ArrowUp');
  for (let i = 0; i < 6; i++) press('ArrowRight');
  assert.equal(current.x, 7, 'I vertical en la última columna');
  press('ArrowUp');
  assert.equal(current.x, 6, 'kick de -1');
  assert.deepEqual(current.shape, [[0, 0, 0, 0], [0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0]]);
});

test('wall kick: la I vertical pegada a la izquierda se corre al rotar', () => {
  startGame();
  spawnPiece(1);
  press('ArrowUp');
  for (let i = 0; i < 10; i++) press('ArrowLeft');
  assert.equal(current.x, -2, 'I vertical en la primera columna');
  press('ArrowUp');
  assert.equal(current.x, 0, 'kick de +2');
  assert.deepEqual(current.shape, [[0, 0, 0, 0], [0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0]]);
});

test('si ningún kick alcanza, la rotación se descarta', () => {
  startGame();
  spawnPiece(1);
  press('ArrowUp');
  press('ArrowLeft');
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 10; c++)
      if (c !== 4) board[r][c] = 1;
  press('ArrowUp');
  assert.equal(current.x, 2);
  assert.deepEqual(current.shape, [[0, 0, 1, 0], [0, 0, 1, 0], [0, 0, 1, 0], [0, 0, 1, 0]]);
});

test('gravedad: baja una fila cada 1000 ms en nivel 1', () => {
  startGame();
  tick(999);
  assert.equal(current.y, 0);
  tick(1);
  assert.equal(current.y, 1);
  tick(1000);
  assert.equal(current.y, 2);
});

test('al tocar el piso la gravedad fija la pieza y aparece la siguiente', () => {
  startGame();
  spawnPiece(2);
  current.y = 18;
  tick(1000);
  assert.deepEqual(boardRows(2), ['....22....', '....22....']);
  assert.equal(current.y, 0);
  assert.equal(score, 0, 'sin puntos por soft drop');
});

test('dropIntervalFor: 90 ms menos por nivel con piso en 100 ms', () => {
  assert.equal(dropIntervalFor(1), 1000);
  assert.equal(dropIntervalFor(2), 910);
  assert.equal(dropIntervalFor(10), 190);
  assert.equal(dropIntervalFor(11), 100);
  assert.equal(dropIntervalFor(15), 100);
});

test('ArrowDown (soft drop) baja una fila y suma 1 punto por fila', () => {
  startGame();
  spawnPiece(2);
  for (let i = 0; i < 3; i++) press('ArrowDown');
  assert.equal(current.y, 3);
  assert.equal(score, 3);
  assert.equal(scoreEl.textContent, '3');
});

test('ArrowDown sobre el piso fija la pieza sin sumar puntos', () => {
  startGame();
  spawnPiece(2);
  current.y = 18;
  press('ArrowDown');
  assert.deepEqual(boardRows(2), ['....22....', '....22....']);
  assert.equal(score, 0);
});

test('hard drop: cae al fondo, suma 2 por fila y fija la pieza', () => {
  startGame();
  spawnPiece(2);
  const ev = press('Space');
  assert.ok(ev.defaultPrevented, 'Space no hace scroll de la página');
  assert.deepEqual(boardRows(2), ['....22....', '....22....']);
  assert.equal(score, 36);
  assert.equal(current.y, 0, 'apareció la pieza siguiente');
});

test('hard drop sobre una pila se apoya en ella', () => {
  startGame();
  setBoard(['..1111....']);
  spawnPiece(2);
  press('Space');
  assert.deepEqual(boardRows(3), ['....22....', '....22....', '..1111....']);
  assert.equal(score, 34);
});

for (const [n, points, energyGain, bottom] of [
  [1, 100, 10, [EMPTY_ROW, '.........1', '.........1', '.........1']],
  [2, 300, 25, [EMPTY_ROW, EMPTY_ROW, '.........1', '.........1']],
  [3, 500, 40, [EMPTY_ROW, EMPTY_ROW, EMPTY_ROW, '.........1']],
  [4, 800, 60, [EMPTY_ROW, EMPTY_ROW, EMPTY_ROW, EMPTY_ROW]],
]) {
  test(`limpiar ${n} línea(s) suma ${points} puntos, carga ${energyGain} de energía y baja lo de arriba`, () => {
    startGame();
    clearLinesWithI(n);
    assert.equal(lines, n);
    assert.equal(score, points + 32, 'puntos de la limpieza + 32 del hard drop');
    assert.equal(energy, energyGain);
    assert.equal(combo, 1);
    assert.equal(linesEl.textContent, String(n));
    assert.equal(scoreEl.textContent, (points + 32).toLocaleString());
    assert.deepEqual(boardRows(4), bottom);
  });
}

test('el puntaje de línea se multiplica por el nivel', () => {
  setStartLevel(3);
  startGame();
  assert.equal(level, 3);
  clearLinesWithI(2);
  assert.equal(score, 300 * 3 + 32);
  assert.equal(level, 3, 'sigue en nivel 3: faltan líneas para subir');
});

test('cada 10 líneas sube el nivel y la caída se acelera', () => {
  startGame();
  clearLinesWithI(4);
  clearLinesWithI(4);
  assert.equal(level, 1);
  clearLinesWithI(4);
  assert.equal(lines, 12);
  assert.equal(level, 2);
  assert.equal(levelEl.textContent, '2');
  assert.equal(dropInterval, 910);
  assert.equal(score, 3 * 832, 'las tres primeras limpiezas puntuaron en nivel 1');
  clearLinesWithI(4);
  assert.equal(score, 3 * 832 + 800 * 2 + 32, 'la cuarta puntúa en nivel 2');
  tick(909);
  const y = current.y;
  tick(1);
  assert.equal(current.y, y + 1, 'la gravedad usa el nuevo intervalo');
});

test('el nivel inicial elegido se respeta al subir de nivel', () => {
  setStartLevel(5);
  startGame();
  assert.equal(level, 5);
  assert.equal(dropInterval, 640);
  clearLinesWithI(4);
  clearLinesWithI(4);
  clearLinesWithI(4);
  assert.equal(level, 6, '5 + floor(12 / 10)');
  assert.equal(dropInterval, 550);
});

test('combo: suma con limpiezas seguidas y se corta con un bloqueo sin línea', () => {
  startGame();
  clearLinesWithI(1);
  clearLinesWithI(1);
  assert.equal(combo, 2);
  assert.equal(comboEl.textContent, '2');
  assert.equal(maxCombo, 2);
  setBoard([]);
  spawnPiece(2);
  press('Space');
  assert.equal(combo, 0);
  assert.equal(comboEl.textContent, '0');
  assert.equal(maxCombo, 2, 'el mejor combo de la partida se conserva');
});

test('tuerca: al fijarla suma 50 por nivel además de la caída', () => {
  startGame();
  spawnPiece(8);
  press('Space');
  assert.equal(score, 17 * 2 + 50);
  assert.deepEqual(boardRows(3), ['....888...', '....8.8...', '....888...']);
});

test('tuerca: el bonus escala con el nivel', () => {
  setStartLevel(4);
  startGame();
  spawnPiece(8);
  press('Space');
  assert.equal(score, 17 * 2 + 50 * 4);
});

test('randomPiece: la tuerca sale con probabilidad menor a 0.08 y nunca con allowNut=false', () => {
  setRandom(0.07);
  assert.equal(randomPiece().type, 8, 'justo bajo el umbral');
  setRandom(0.08);
  assert.equal(randomPiece().type, 1, 'en el umbral ya no sale tuerca');
  setRandom(0.999);
  assert.equal(randomPiece().type, 7);
  setRandom(0);
  assert.equal(randomPiece(false).type, 1, 'con allowNut=false nunca es tuerca');
});

test('la cola nunca tiene dos tuercas seguidas', () => {
  setRandom(0);
  startGame();
  const types = [current, ...queue].map(p => p.type);
  assert.deepEqual(types, [8, 1, 8, 1, 8, 1]);
});

test('con el azar normal no salen tuercas ni power-ups sueltos', () => {
  setRandom(0.5);
  startGame();
  assert.ok([current, ...queue].every(p => p.type >= 1 && p.type <= 7));
});

test('game over: la pila llega arriba, aparece el overlay y el juego deja de responder', () => {
  setRandom(0.2);
  startGame();
  for (let i = 0; i < 9; i++) press('Space');
  assert.equal(gameOver, false, 'con 9 piezas todavía hay lugar');
  press('Space');
  assert.equal(gameOver, true);
  assert.equal(score, 180);
  assert.ok(!overlay.classList.contains('hidden'), 'overlay visible');
  assert.equal(overlayTitle.textContent, 'GAME OVER');
  assert.equal(overlayScore.textContent, 'Puntuación: 180');
  assert.ok(resumeBtn.classList.contains('hidden'), 'sin botón Reanudar');
  const x = current.x;
  press('ArrowLeft');
  press('Space');
  assert.equal(current.x, x, 'las teclas de juego se ignoran');
  assert.equal(score, 180);
});

test('tras un game over, Reiniciar empieza una partida limpia', () => {
  playToGameOver();
  restartBtn.click();
  cancelAnimationFrame(animId);
  assert.equal(gameOver, false);
  assert.ok(boardIsEmpty());
  assert.equal(score, 0);
  assert.equal(lines, 0);
  assert.equal(level, 1);
  assert.ok(overlay.classList.contains('hidden'));
});
