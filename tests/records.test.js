// Records: Top 5 with names, best combo / max lines, legacy migration, reset, corrupt storage.
// playToGameOver() ends a game with 180 points, level 1, 0 lines and no combo.
'use strict';

const stored = () => JSON.parse(localStorage.getItem('tetris-records'));
const entry = (name, points) => ({ name, score: points, level: 1, lines: 3, date: 'd' + points });
const preload = (entries, extra = {}) =>
  localStorage.setItem('tetris-records', JSON.stringify({ scores: entries, bestCombo: 0, maxLines: 0, ...extra }));
const submitName = name => {
  nameInput.value = name;
  nameForm.requestSubmit();
};

test('game over con puntaje abre el formulario y previsualiza el puesto sin guardar todavía', () => {
  playToGameOver();
  assert.ok(!nameForm.classList.contains('hidden'));
  assert.equal(nameMsg.textContent, '¡Entraste al Top 5! Puesto #1');
  assert.equal(nameInput.value, '');
  assert.ok(!recordsBox.classList.contains('hidden'));
  assert.equal(recordsList.children.length, 1);
  assert.equal(recordsList.children[0].textContent, '… — 180 · Nv 1 · 0 lín.');
  assert.equal(recordsList.children[0].className, 'scores-current');
  assert.deepEqual(stored().scores, [], 'todavía no se guardó el puntaje');
});

test('guardar con el formulario deja el récord ordenado y resaltado', () => {
  playToGameOver();
  submitName('Ana');
  const rec = stored();
  assert.equal(rec.scores.length, 1);
  assert.equal(rec.scores[0].name, 'Ana');
  assert.equal(rec.scores[0].score, 180);
  assert.equal(rec.scores[0].level, 1);
  assert.equal(rec.scores[0].lines, 0);
  assert.equal(typeof rec.scores[0].date, 'string');
  assert.ok(nameForm.classList.contains('hidden'), 'el formulario se oculta');
  assert.equal(localStorage.getItem('tetris-player-name'), 'Ana');
  assert.equal(recordsList.children[0].textContent, 'Ana — 180 · Nv 1 · 0 lín.');
  assert.equal(recordsList.children[0].className, 'scores-current');
  assert.equal(scoresList.children[0].textContent, 'Ana — 180 · Nv 1 · 0 lín.', 'también en el menú 🏆');
});

for (const [typed, saved] of [
  ['', 'Jugador'],
  ['   ', 'Jugador'],
  ['  Bo  ', 'Bo'],
  ['abcdefghijklmnop', 'abcdefghijkl'],
]) {
  test(`el nombre ${JSON.stringify(typed)} se guarda como ${JSON.stringify(saved)}`, () => {
    playToGameOver();
    submitName(typed);
    assert.equal(stored().scores[0].name, saved);
  });
}

test('el último nombre se sugiere en el siguiente game over', () => {
  playToGameOver();
  submitName('Ana');
  playToGameOver();
  assert.equal(nameInput.value, 'Ana');
  assert.equal(nameMsg.textContent, '¡Entraste al Top 5! Puesto #2', 'el empate queda detrás del anterior');
});

test('reiniciar sin guardar conserva el récord con el nombre escrito', () => {
  playToGameOver();
  nameInput.value = 'Zoe';
  restartBtn.click();
  cancelAnimationFrame(animId);
  assert.equal(stored().scores[0].name, 'Zoe');
  assert.equal(stored().scores[0].score, 180);
  assert.ok(nameForm.classList.contains('hidden'));
  assert.ok(recordsBox.classList.contains('hidden'));
});

test('reiniciar sin guardar ni escribir nombre usa "Jugador"', () => {
  playToGameOver();
  restartBtn.click();
  cancelAnimationFrame(animId);
  assert.equal(stored().scores[0].name, 'Jugador');
});

test('con el Top 5 lleno, 180 entra en el puesto 5 y expulsa al último', () => {
  preload([entry('A', 500), entry('B', 400), entry('C', 300), entry('D', 200), entry('E', 100)]);
  playToGameOver();
  assert.equal(nameMsg.textContent, '¡Entraste al Top 5! Puesto #5');
  submitName('Nuevo');
  assert.deepEqual(stored().scores.map(s => s.name), ['A', 'B', 'C', 'D', 'Nuevo']);
});

test('un puntaje que no alcanza el Top 5 no pide nombre', () => {
  preload([entry('A', 900), entry('B', 800), entry('C', 500), entry('D', 300), entry('E', 200)]);
  playToGameOver();
  assert.ok(nameForm.classList.contains('hidden'));
  assert.equal(pendingEntry, null);
  assert.equal(recordsList.children.length, 5);
  assert.deepEqual(stored().scores.map(s => s.name), ['A', 'B', 'C', 'D', 'E']);
});

test('en un empate el récord más viejo queda primero', () => {
  preload([entry('Vieja', 180)]);
  playToGameOver();
  assert.equal(nameMsg.textContent, '¡Entraste al Top 5! Puesto #2');
  submitName('Nueva');
  assert.deepEqual(stored().scores.map(s => s.name), ['Vieja', 'Nueva']);
});

test('mejor combo y máximo de líneas se actualizan y avisan que son nuevos', () => {
  setRandom(0.2);
  startGame();
  clearLinesWithI(4);
  clearLinesWithI(4);
  let guard = 0;
  while (!gameOver && guard++ < 60) press('Space');
  assert.ok(gameOver, 'la partida terminó apilando piezas');
  assert.equal(recordsStats.textContent, 'Mejor combo: x2 ¡Nuevo! · Máx. líneas: 8 ¡Nuevo!');
  assert.equal(stored().bestCombo, 2);
  assert.equal(stored().maxLines, 8);

  playToGameOver(); // no combo, no lines
  assert.equal(recordsStats.textContent, 'Mejor combo: x2 · Máx. líneas: 8');
  assert.equal(stored().bestCombo, 2, 'un peor resultado no pisa el récord');
  assert.equal(stored().maxLines, 8);
});

test('el menú 🏆 lista el Top 5 con las estadísticas', () => {
  preload([entry('A', 500), entry('B', 400)], { bestCombo: 4, maxLines: 12 });
  startGame();
  scoresBtn.click();
  assert.equal(scoresOpen, true);
  assert.deepEqual([...scoresList.children].map(li => li.textContent), [
    'A — 500 · Nv 1 · 3 lín.',
    'B — 400 · Nv 1 · 3 lín.',
  ]);
  assert.equal(scoresStats.textContent, 'Mejor combo: x4 · Máx. líneas: 12');
});

test('sin récords el listado dice que todavía no hay', () => {
  startGame();
  scoresBtn.click();
  assert.equal(scoresList.children.length, 1);
  assert.equal(scoresList.children[0].textContent, 'Todavía no hay récords');
  assert.equal(scoresStats.textContent, 'Mejor combo: x0 · Máx. líneas: 0');
});

test('loadRecords ignora datos que no son JSON', () => {
  localStorage.setItem('tetris-records', 'no es json');
  assert.deepEqual(loadRecords(), { scores: [], bestCombo: 0, maxLines: 0 });
  refreshRecordsViews(); // renders without throwing
});

test('loadRecords ignora una estructura inesperada', () => {
  localStorage.setItem('tetris-records', JSON.stringify({ scores: 'x' }));
  assert.deepEqual(loadRecords(), { scores: [], bestCombo: 0, maxLines: 0 });
  localStorage.setItem('tetris-records', 'null');
  assert.deepEqual(loadRecords(), { scores: [], bestCombo: 0, maxLines: 0 });
});

test('loadRecords descarta entradas inválidas y números que no lo son', () => {
  localStorage.setItem('tetris-records', JSON.stringify({
    scores: [entry('A', 10), { name: 5, score: 1 }, null, entry('B', 20)],
    bestCombo: 'x',
    maxLines: 7,
  }));
  const rec = loadRecords();
  assert.deepEqual(rec.scores.map(s => s.name), ['A', 'B']);
  assert.equal(rec.bestCombo, 0);
  assert.equal(rec.maxLines, 7);
});

test('loadRecords se queda con los primeros 5', () => {
  preload([1, 2, 3, 4, 5, 6, 7].map(n => entry('N' + n, 100 - n)));
  assert.deepEqual(loadRecords().scores.map(s => s.name), ['N1', 'N2', 'N3', 'N4', 'N5']);
});

test('migración: el Top 10 anónimo anterior se importa una sola vez', () => {
  localStorage.setItem('tetris-scores', JSON.stringify([
    { score: 300, level: 2, date: 'd1' },
    { score: 900, level: 3, date: 'd2' },
    { bad: true },
    { score: 50, level: 1, date: 'd3' },
  ]));
  const expected = [
    { name: '—', score: 900, level: 3, lines: 0, date: 'd2' },
    { name: '—', score: 300, level: 2, lines: 0, date: 'd1' },
    { name: '—', score: 50, level: 1, lines: 0, date: 'd3' },
  ];
  assert.deepEqual(loadRecords().scores, expected);
  assert.equal(localStorage.getItem('tetris-scores'), null, 'la clave vieja se borra');
  assert.deepEqual(stored().scores, expected, 'la nueva ya quedó escrita');
  assert.deepEqual(loadRecords().scores, expected, 'la segunda lectura sale de la clave nueva');
});

test('migración: se queda con los 5 mejores', () => {
  localStorage.setItem('tetris-scores', JSON.stringify(
    [10, 70, 30, 90, 50, 20, 80].map(n => ({ score: n, level: 1, date: 'd' + n }))));
  assert.deepEqual(loadRecords().scores.map(s => s.score), [90, 80, 70, 50, 30]);
});

test('migración al cargar la página: la pantalla de inicio muestra el Top viejo', async () => {
  localStorage.setItem('tetris-scores', JSON.stringify([{ score: 900, level: 3, date: 'd2' }]));
  const win = await loadGame();
  const items = [...win.document.getElementById('records-list').children];
  assert.deepEqual(items.map(li => li.textContent), ['— — 900 · Nv 3 · 0 lín.']);
});

test('borrar récords pide confirmar con un segundo clic', () => {
  preload([entry('A', 500)], { bestCombo: 4, maxLines: 12 });
  startGame();
  scoresBtn.click();
  resetBtns[0].click();
  assert.equal(resetBtns[0].dataset.armed, '1');
  assert.equal(resetBtns[0].textContent, '¿Seguro? Click de nuevo');
  assert.equal(stored().scores.length, 1, 'un clic no borra nada');
  resetBtns[0].click();
  assert.equal(localStorage.getItem('tetris-records'), null);
  assert.equal(scoresList.children[0].textContent, 'Todavía no hay récords');
  assert.equal(scoresStats.textContent, 'Mejor combo: x0 · Máx. líneas: 0');
  assert.equal(resetBtns[0].textContent, 'Borrar récords');
  assert.equal(resetBtns[0].dataset.armed, undefined);
});

test('armar un botón desarma al otro', () => {
  startGame();
  resetBtns[0].click();
  resetBtns[1].click();
  assert.equal(resetBtns[0].dataset.armed, undefined);
  assert.equal(resetBtns[0].textContent, 'Borrar récords');
  assert.equal(resetBtns[1].dataset.armed, '1');
});

test('el botón armado se desarma solo a los 3 segundos', async () => {
  preload([entry('A', 500)]);
  startGame();
  resetBtns[0].click();
  await sleep(3100);
  assert.equal(resetBtns[0].dataset.armed, undefined);
  assert.equal(resetBtns[0].textContent, 'Borrar récords');
  assert.equal(stored().scores.length, 1, 'no se borró nada');
});

test('borrar con un récord pendiente descarta también el formulario', () => {
  playToGameOver();
  assert.ok(pendingEntry);
  resetBtns[1].click();
  resetBtns[1].click();
  assert.equal(pendingEntry, null);
  assert.ok(nameForm.classList.contains('hidden'));
  assert.equal(localStorage.getItem('tetris-records'), null);
});

test('las teclas escritas en el campo de nombre no llegan al juego', () => {
  startGame();
  const x = current.x;
  press('ArrowLeft', nameInput);
  press('Space', nameInput);
  assert.equal(current.x, x);
  assert.equal(score, 0);
  press('ArrowLeft');
  assert.equal(current.x, x - 1, 'en cambio, fuera del campo sí');
});
