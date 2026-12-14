// Power-ups: offered every 5 lines, applied (never merged) when they land.
'use strict';

test('se ofrece un power-up al cruzar cada 5 líneas y aparece como NEXT', () => {
  setRandom(0.1); // randomPower() -> bomb
  startGame();
  clearLinesWithI(4);
  assert.equal(lines, 4);
  assert.ok(!queue.some(p => isPower(p.type)), 'con 4 líneas todavía no hay power-up');
  assert.ok(challengeBadge.classList.contains('hidden'));

  clearLinesWithI(4);
  assert.equal(lines, 8);
  assert.equal(queue[0].type, 9, 'la bomba es la próxima pieza');
  assert.equal(pendingPower, false, 'el pendiente ya se convirtió en pieza');
  assert.ok(!challengeBadge.classList.contains('hidden'), 'cartel visible');
  assert.equal(challengeBadge.textContent, '¡BOMBA!');
  assert.ok(nextCanvas.classList.contains('challenge'));

  press('Space'); // lock the current piece: the bomb comes in
  assert.equal(current.type, 9);
  assert.deepEqual(current.shape, [[9]]);
  assert.equal(current.x, 5);
  assert.ok(!queue.some(p => isPower(p.type)), 'se ofrece uno solo');
  assert.ok(challengeBadge.classList.contains('hidden'), 'el cartel se apaga');
});

test('un segundo power-up llega al pasar las 10 líneas', () => {
  setRandom(0.1);
  startGame();
  clearLinesWithI(4);
  clearLinesWithI(4);
  assert.equal(queue[0].type, 9);
  clearLinesWithI(4); // 12 lines: crosses 10
  assert.equal(current.type, 9, 'llegó el primer power-up');
  assert.equal(queue[0].type, 9, 'y ya viene otro');
});

test('el cartel del NEXT nombra cada power-up', () => {
  startGame();
  const names = { 9: 'BOMBA', 10: 'RAYO', 11: 'TINTE', 12: 'GRAVEDAD', 13: 'CONGELAR' };
  for (const [type, name] of Object.entries(names)) {
    queue.unshift(createPiece(Number(type)));
    drawNext();
    assert.equal(challengeBadge.textContent, `¡${name}!`);
    queue.shift();
  }
});

test('randomPower elige entre los cinco tipos según el azar', () => {
  const picked = [0.1, 0.3, 0.5, 0.7, 0.9].map(r => { setRandom(r); return randomPower().type; });
  assert.deepEqual(picked, [9, 10, 11, 12, 13]);
});

test('bomba: destruye el área de 3x3 donde cae y suma 10 por bloque', () => {
  startGame();
  setBoard(['....5.....', '...33333..', '2.........']);
  spawnPiece(9);
  press('Space');
  assert.deepEqual(boardRows(3), ['..........', '...3...3..', '2.........']);
  assert.equal(score, 4 * 10 + 17 * 2);
  assert.equal(scoreEl.textContent, '74');
});

test('bomba contra la pared izquierda no se sale del tablero', () => {
  startGame();
  setBoard(['11........']);
  spawnPiece(9);
  for (let i = 0; i < 6; i++) press('ArrowLeft');
  assert.equal(current.x, 0);
  press('Space');
  assert.deepEqual(boardRows(1), ['..........']);
  assert.equal(score, 2 * 10 + 18 * 2);
});

test('los puntos del power-up se multiplican por el nivel', () => {
  setStartLevel(2);
  startGame();
  setBoard(['....1.....']);
  spawnPiece(9);
  press('Space');
  assert.equal(score, 1 * 10 * 2 + 19 * 2);
});

test('rayo: borra la columna y la fila donde cae, y baja lo de arriba', () => {
  startGame();
  setBoard(['..3.....3.', '.....4....', '...22.....', '11.1111111']);
  spawnPiece(10);
  press('Space');
  assert.deepEqual(boardRows(4), ['..........', '..........', '...22.....', '11.11.1111']);
  assert.equal(score, 4 * 10 + 16 * 2);
});

test('tinte: borra todos los bloques del color sobre el que cae', () => {
  startGame();
  setBoard(['.....3...2', '3...3.....', '2........3']);
  spawnPiece(11);
  press('Space');
  assert.deepEqual(boardRows(3), ['.........2', '..........', '2.........']);
  assert.equal(score, 4 * 10 + 16 * 2);
});

test('tinte en el piso toma el color del vecino', () => {
  startGame();
  setBoard(['..7.......', '7...7.....']);
  spawnPiece(11);
  press('Space');
  assert.ok(boardIsEmpty(), 'se fueron los tres bloques del color 7');
  assert.equal(score, 3 * 10 + 19 * 2);
});

test('tinte sin color debajo ni al costado no destruye nada', () => {
  startGame();
  setBoard(['1.........']);
  spawnPiece(11);
  press('Space');
  assert.deepEqual(boardRows(1), ['1.........']);
  assert.equal(score, 19 * 2);
});

test('gravedad: los bloques flotantes caen hasta apoyarse, en orden', () => {
  startGame();
  board[10][0] = 1;
  board[5][0] = 2;
  board[12][9] = 3;
  spawnPiece(12);
  press('Space');
  assert.deepEqual(boardRows(2), ['2.........', '1........3']);
  assert.equal(board.flat().filter(Boolean).length, 3, 'no se pierde ni se crea ningún bloque');
  assert.equal(score, 19 * 2, 'la gravedad no suma puntos propios');
});

test('congelar: suspende la gravedad 5 s pero el jugador sigue moviendo', () => {
  startGame();
  spawnPiece(13);
  press('Space');
  assert.equal(freezeLeft, 5000);
  tick(1); // the badge refreshes on the next frame
  assert.ok(!freezeBadge.classList.contains('hidden'));
  assert.equal(freezeBadge.textContent, '❄ 5.0s');
  const y = current.y;
  for (let i = 0; i < 4; i++) tick(1000);
  assert.equal(current.y, y, 'la pieza no baja mientras está congelado');
  assert.equal(freezeLeft, 999);
  assert.equal(freezeBadge.textContent, '❄ 1.0s');
  press('ArrowDown');
  assert.equal(current.y, y + 1, 'el soft drop del jugador sí funciona');
  tick(1000);
  assert.equal(freezeLeft, 0);
  assert.ok(freezeBadge.classList.contains('hidden'), 'el cartel se apaga');
  const y2 = current.y;
  tick(1000);
  assert.equal(current.y, y2 + 1, 'la gravedad vuelve');
});

test('los power-ups no quedan fijados en el tablero', () => {
  for (const type of [9, 10, 11, 12, 13]) {
    startGame();
    spawnPiece(type);
    press('Space');
    assert.ok(boardIsEmpty(), `el power-up ${type} se consumió sin dejar bloque`);
  }
});

test('un power-up se activa donde cae aunque se lo mueva con las flechas', () => {
  startGame();
  setBoard(['....5.....']);
  spawnPiece(9);
  press('ArrowLeft'); // x: 5 -> 4, right above the block
  press('Space');
  assert.ok(boardIsEmpty(), 'la bomba cayó en la columna 4 y se llevó el bloque');
});
