// Energy bar and the six energy abilities (E opens the menu, 1-6 / buttons pick one, C releases the hold).
// fillEnergy() earns the energy with two real line clears: lines = 7, score = 1364, combo = 2,
// current = S (type 4) and a pending tint power-up (type 11) as the next piece.
'use strict';

test('la barra de energía se llena con las líneas y se detiene en 100', () => {
  startGame();
  assert.equal(energyFill.style.width, '0%');
  clearLinesWithI(4);
  assert.equal(energy, 60);
  assert.equal(energyFill.style.width, '60%');
  assert.ok(!energyBar.classList.contains('full'));
  assert.ok(energyHint.classList.contains('hidden'));
  clearLinesWithI(3);
  assert.equal(energy, 100);
  assert.equal(energyFill.style.width, '100%');
  assert.ok(energyBar.classList.contains('full'));
  assert.ok(!energyHint.classList.contains('hidden'), 'aparece "E: activar habilidad"');
  clearLinesWithI(4);
  assert.equal(energy, 100, 'no pasa de 100');
});

test('E sin la barra llena no abre el menú', () => {
  startGame();
  press('KeyE');
  assert.equal(menuOpen, false);
  assert.ok(abilityMenu.classList.contains('hidden'));
  assert.ok(overlay.classList.contains('hidden'));
  clearLinesWithI(2); // 25 energy: still not enough
  press('KeyE');
  assert.equal(menuOpen, false);
});

test('E con la barra llena abre el menú, lo pausa todo y habilita las seis habilidades', () => {
  startGame();
  fillEnergy();
  assert.equal(score, 1364);
  assert.equal(combo, 2);
  press('KeyE');
  assert.equal(menuOpen, true);
  assert.ok(!abilityMenu.classList.contains('hidden'));
  assert.ok(overlayBox.classList.contains('hidden'), 'no se ve la caja de pausa');
  assert.ok(!overlay.classList.contains('hidden'));
  assert.deepEqual([...abilityButtons].map(b => b.disabled), [false, false, false, false, false, false]);
  const x = current.x;
  press('ArrowLeft');
  assert.equal(current.x, x, 'las teclas de juego no mueven la pieza con el menú abierto');
  press('KeyP');
  assert.equal(paused, false, 'P no pausa encima del menú');
});

test('Esc cierra el menú sin gastar energía y el juego sigue', () => {
  startGame();
  fillEnergy();
  press('KeyE');
  press('Escape');
  assert.equal(menuOpen, false);
  assert.ok(overlay.classList.contains('hidden'));
  assert.ok(!overlayBox.classList.contains('hidden'), 'la caja de pausa queda lista para la próxima vez');
  assert.equal(energy, 100);
  const y = current.y;
  tick(1000);
  assert.equal(current.y, y + 1, 'el reloj vuelve a correr');
});

test('E dentro del menú y el botón Cancelar también lo cierran', () => {
  startGame();
  fillEnergy();
  press('KeyE');
  press('KeyE');
  assert.equal(menuOpen, false);
  press('KeyE');
  abilityCancel.click();
  assert.equal(menuOpen, false);
  assert.ok(overlay.classList.contains('hidden'));
  assert.equal(energy, 100);
});

test('E se ignora con el juego en pausa', () => {
  startGame();
  fillEnergy();
  press('KeyP');
  press('KeyE');
  assert.equal(menuOpen, false);
});

test('habilidad 1: ver las próximas 5 muestra la cola y se apaga tras 5 piezas', () => {
  startGame();
  fillEnergy();
  assert.ok(queueSection.classList.contains('hidden'));
  press('KeyE');
  press('Digit1');
  assert.equal(previewLeft, 5);
  assert.ok(!queueSection.classList.contains('hidden'));
  assert.ok(hasPixels(queueCtx, 120, 180), 'se dibujaron las piezas de la cola');
  assert.equal(energy, 0, 'se gasta toda la energía');
  assert.equal(energyFill.style.width, '0%');
  assert.equal(menuOpen, false);
  press('Space');
  press('Space');
  assert.equal(previewLeft, 3);
  assert.ok(!queueSection.classList.contains('hidden'));
  press('Space');
  press('Space');
  press('Space');
  assert.equal(previewLeft, 0);
  assert.ok(queueSection.classList.contains('hidden'));
  assert.ok(!hasPixels(queueCtx, 120, 180), 'la cola se borró');
});

test('habilidad 2: cambia la pieza actual por otra de las 7 comunes', () => {
  startGame();
  fillEnergy();
  spawnPiece(3);
  setRandom(0);
  press('KeyE');
  press('Digit2');
  assert.equal(current.type, 1, 'primera de las seis restantes');
  assert.deepEqual(current.shape, [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]]);
  assert.equal(current.y, 0);
  assert.equal(energy, 0);
  assert.equal(menuOpen, false);
});

test('habilidad 2: nunca devuelve el mismo tipo', () => {
  startGame();
  fillEnergy();
  spawnPiece(7);
  setRandom(0.99);
  press('KeyE');
  press('Digit2');
  assert.equal(current.type, 6, 'la última de [1..6] porque el 7 se excluye');
});

test('habilidad 2: si la nueva no entra arriba, aparece donde estaba la actual', () => {
  startGame();
  fillEnergy();
  spawnPiece(2);
  current.x = 4;
  current.y = 10;
  board[1][3] = 1; // blocks the I at its spawn position
  setRandom(0);
  press('KeyE');
  press('Digit2');
  assert.equal(current.type, 1);
  assert.equal(current.x, 4);
  assert.equal(current.y, 10);
  assert.equal(energy, 0);
});

test('habilidad 2: si no hay lugar en ningún lado conserva la energía y el menú', () => {
  startGame();
  fillEnergy();
  spawnPiece(2);
  current.x = 4;
  current.y = 10;
  board[1][6] = 1;  // blocks the I at the top
  board[11][7] = 1; // and where the O is
  setRandom(0);
  press('KeyE');
  press('Digit2');
  assert.equal(current.type, 2, 'sigue la O');
  assert.equal(energy, 100, 'la energía no se gasta');
  assert.equal(menuOpen, true, 'el menú queda abierto para elegir otra');
  press('Escape');
  assert.equal(menuOpen, false);
});

test('habilidad 3: ralentizar duplica el intervalo de caída durante 10 s', () => {
  startGame();
  fillEnergy();
  press('KeyE');
  press('Digit3');
  assert.equal(slowLeft, 10000);
  assert.ok(!slowBadge.classList.contains('hidden'));
  assert.equal(slowBadge.textContent, '🐢 10.0s');
  tick(1999);
  assert.equal(current.y, 0, 'a 1999 ms todavía no cayó (el intervalo es 2000)');
  assert.equal(slowBadge.textContent, '🐢 8.0s');
  tick(1);
  assert.equal(current.y, 1);
  tick(8000);
  assert.equal(slowLeft, 0);
  assert.ok(slowBadge.classList.contains('hidden'), 'el cartel se apaga');
  assert.equal(current.y, 2);
  tick(999);
  assert.equal(current.y, 2, 'vuelve el intervalo normal de 1000');
  tick(1);
  assert.equal(current.y, 3);
});

test('habilidad 4: deshacer devuelve tablero, puntaje, nivel, cola y combo de antes del último bloqueo', () => {
  startGame();
  fillEnergy();
  const queueBefore = queue.slice();
  clearLinesWithI(4);
  assert.equal(lines, 11);
  assert.equal(level, 2);
  assert.equal(combo, 3);
  assert.equal(score, 1364 + 832);
  press('KeyE');
  assert.equal(abilityButtons[3].disabled, false);
  press('Digit4');
  assert.equal(lines, 7);
  assert.equal(level, 1);
  assert.equal(dropInterval, 1000);
  assert.equal(combo, 2);
  assert.equal(maxCombo, 2);
  assert.equal(score, 1364 + 32, 'conserva los puntos del hard drop, que ya se habían sumado al fijar');
  assert.deepEqual(boardRows(5), ['..........', '111111111.', '111111111.', '111111111.', '111111111.']);
  assert.equal(current.type, 1, 'vuelve la I que se había colocado');
  assert.equal(current.y, 0);
  assert.equal(queue.length, 5);
  assert.ok(queue.every((p, i) => p === queueBefore[i]), 'la cola es la de antes del bloqueo');
  assert.equal(levelEl.textContent, '1');
  assert.equal(linesEl.textContent, '7');
  assert.equal(comboEl.textContent, '2');
  assert.equal(energy, 0);
  assert.equal(lastSnapshot, null);
  assert.equal(ABILITIES[3].available(), false, 'no se puede deshacer dos veces seguidas');
});

test('habilidad 4: se puede volver a jugar la pieza deshecha y limpiar las líneas', () => {
  startGame();
  fillEnergy();
  clearLinesWithI(4);
  press('KeyE');
  press('Digit4');
  press('ArrowUp'); // the restored I starts horizontal again: rotate it to vertical
  for (let i = 0; i < 4; i++) press('ArrowRight');
  press('Space');
  assert.equal(lines, 11);
  assert.ok(boardIsEmpty());
});

test('habilidad 5: reservar guarda la pieza, toma la siguiente y C la devuelve', () => {
  startGame();
  fillEnergy();
  const a = current.type;
  const b = queue[0].type;
  assert.equal(b, 11, 'la que sigue es el tinte pendiente');
  press('KeyE');
  press('Digit5');
  assert.equal(hold, a);
  assert.equal(current.type, b);
  assert.equal(energy, 0);
  assert.ok(hasPixels(holdCtx, 120, 60), 'la reserva se dibuja');
  assert.equal(ABILITIES[4].available(), false, 'con la reserva ocupada no se puede volver a reservar');
  press('KeyC');
  assert.equal(current.type, a, 'vuelve la pieza reservada');
  assert.equal(queue[0].type, b, 'y la que estaba en juego regresa al frente de la cola');
  assert.equal(hold, null);
  assert.ok(!hasPixels(holdCtx, 120, 60), 'la reserva se vacía');
  assert.equal(ABILITIES[4].available(), true);
  press('KeyC');
  assert.equal(current.type, a, 'C sin reserva no hace nada');
});

test('habilidad 5: no se puede reservar un power-up', () => {
  startGame();
  fillEnergy();
  press('Space');
  assert.equal(current.type, 11, 'el tinte es ahora la pieza actual');
  press('KeyE');
  assert.equal(abilityButtons[4].disabled, true);
  assert.equal(abilityButtons[0].disabled, false);
  press('Digit5');
  assert.equal(hold, null);
  assert.equal(menuOpen, true, 'el menú sigue abierto');
  assert.equal(energy, 100);
  press('Escape');
});

test('los botones del menú ejecutan las habilidades', () => {
  startGame();
  fillEnergy();
  press('KeyE');
  abilityButtons[2].click();
  assert.equal(slowLeft, 10000);
  assert.equal(energy, 0);
  assert.equal(menuOpen, false);
});

test('el teclado numérico también elige habilidad', () => {
  startGame();
  fillEnergy();
  press('KeyE');
  press('Numpad3');
  assert.equal(slowLeft, 10000);
});
