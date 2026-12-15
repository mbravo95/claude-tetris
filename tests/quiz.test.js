// Habilidad 6, el quiz: se abre desde el menú de energía (tecla 6 o botón), pausa el juego,
// se responde con 1-4 o con clic, y tiene 10 s de límite. Acierto = +500 × nivel.
// Con Math.random = 0 sale la pregunta 0 ("typeof null", correcta: opción 2 = índice 1);
// con 0.5 sale la 10 ("Array.isArray([])", correcta: opción 1 = índice 0).
// fillEnergy() deja lines = 7 (nivel 1), score = 1364 y la barra llena.
'use strict';

// Barra llena + menú abierto; fija el azar justo antes de elegir la habilidad.
function openMenu() {
  startGame();
  fillEnergy();
  press('KeyE');
}

function openQuiz(random = 0) {
  openMenu();
  setRandom(random);
  press('Digit6');
}

test('el banco tiene 20 preguntas, cada una con 4 opciones y una respuesta válida', () => {
  assert.equal(QUIZ_QUESTIONS.length, 20);
  QUIZ_QUESTIONS.forEach((q, i) => {
    assert.equal(q.options.length, 4, `pregunta ${i}: opciones`);
    assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer <= 3, `pregunta ${i}: answer`);
    assert.ok(q.q.length > 0, `pregunta ${i}: texto`);
  });
});

test('el menú de habilidades tiene 6 botones y el sexto es Quiz', () => {
  openMenu();
  assert.equal(abilityButtons.length, 6);
  assert.deepEqual([...abilityButtons].map(b => b.disabled), [false, false, false, false, false, false]);
  assert.ok(abilityButtons[5].textContent.includes('Quiz'));
});

test('la tecla 6 abre el quiz con la pregunta y las 4 opciones del banco', () => {
  openQuiz(0);
  assert.equal(quizOpen, true);
  assert.equal(menuOpen, true);
  assert.ok(!quizMenu.classList.contains('hidden'));
  assert.ok(abilityMenu.classList.contains('hidden'));
  assert.ok(!overlay.classList.contains('hidden'));
  assert.equal(quizQuestionEl.textContent, '¿Qué devuelve typeof null?');
  assert.deepEqual([...quizOptions].map(b => b.querySelector('span').textContent), ['null', 'object', 'undefined', 'number']);
  assert.equal(quizTimerEl.textContent, '10');
  assert.equal(quizResultEl.textContent, '');
});

test('el botón del menú también abre el quiz, y con otro azar sale otra pregunta', () => {
  openMenu();
  setRandom(0.5);
  abilityButtons[5].click();
  assert.equal(quizOpen, true);
  assert.equal(quizQuestionEl.textContent, '¿Qué devuelve Array.isArray([])?');
});

test('abrir el quiz gasta la energía al instante', () => {
  openQuiz(0);
  assert.equal(energy, 0);
  assert.equal(energyFill.style.width, '0%');
  assert.ok(energyHint.classList.contains('hidden'));
});

test('acertar con una tecla suma 500 × nivel (nivel 1 → +500) y marca la correcta', () => {
  openQuiz(0);
  press('Digit2');
  assert.equal(score, 1864);
  assert.equal(scoreEl.textContent, '1,864');
  assert.ok(quizOptions[1].classList.contains('correct'));
  assert.equal(quizResultEl.textContent, '¡Correcto! +500');
  assert.deepEqual([...quizOptions].map(b => b.disabled), [true, true, true, true]);
});

test('el teclado numérico también responde', () => {
  openQuiz(0);
  press('Numpad2');
  assert.equal(score, 1864);
});

test('acertar con un clic en nivel 3 suma 1500', () => {
  setStartLevel(3);
  openQuiz(0);
  assert.equal(level, 3);
  const before = score;
  quizOptions[1].click();
  assert.equal(score, before + 1500);
  assert.equal(quizResultEl.textContent, '¡Correcto! +1500');
});

test('una respuesta incorrecta no cambia el puntaje y muestra la correcta', () => {
  openQuiz(0);
  press('Digit3');
  assert.equal(score, 1364);
  assert.ok(quizOptions[2].classList.contains('wrong'));
  assert.ok(quizOptions[1].classList.contains('correct'));
  assert.equal(quizResultEl.textContent, 'Incorrecto');
});

test('responder dos veces solo cuenta la primera', () => {
  openQuiz(0);
  press('Digit2');
  press('Digit2');
  quizOptions[1].click();
  press('Digit1');
  assert.equal(score, 1864);
});

test('la energía queda en 0 tanto si se acierta como si se falla', () => {
  openQuiz(0);
  press('Digit2');
  quizTick(QUIZ_RESULT_MS);
  assert.equal(energy, 0);
  openQuiz(0);
  press('Digit4');
  quizTick(QUIZ_RESULT_MS);
  assert.equal(energy, 0);
});

test('a los 9999 ms sigue esperando; a los 10000 ms es fallo por tiempo sin sumar', () => {
  openQuiz(0);
  quizTick(9999);
  assert.equal(quizTimerEl.textContent, '1');
  assert.ok(quizTimerEl.classList.contains('low'));
  assert.equal(quizResultEl.textContent, '');
  quizTick(1);
  assert.equal(quizResultEl.textContent, '¡Se acabó el tiempo!');
  assert.equal(score, 1364);
  assert.ok(quizOptions[1].classList.contains('correct'));
  assert.deepEqual([...quizOptions].map(b => b.disabled), [true, true, true, true]);
});

test('el contador avanza solo con el reloj real', async () => {
  openQuiz(0);
  await sleep(300);
  assert.ok(quizLeft < 9900, `quizLeft = ${quizLeft}`);
  assert.ok(quizLeft > 8000, `quizLeft = ${quizLeft}`);
});

test('P, Esc, E, C y las teclas de juego no hacen nada con el quiz abierto', () => {
  openQuiz(0);
  const x = current.x, y = current.y, snapshot = JSON.stringify(board);
  ['KeyP', 'Escape', 'KeyE', 'KeyC', 'Digit5', 'Digit6', 'ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'KeyX', 'Space']
    .forEach(code => press(code));
  assert.equal(quizOpen, true);
  assert.equal(menuOpen, true);
  assert.equal(paused, false);
  assert.equal(current.x, x);
  assert.equal(current.y, y);
  assert.equal(JSON.stringify(board), snapshot);
  assert.equal(score, 1364);
  assert.ok(!quizMenu.classList.contains('hidden'));
});

test('el resultado queda 1200 ms en pantalla y luego el juego se reanuda', () => {
  openQuiz(0);
  press('Digit2');
  quizTick(1199);
  assert.equal(quizOpen, true);
  assert.ok(!overlay.classList.contains('hidden'));
  quizTick(1);
  assert.equal(quizOpen, false);
  assert.equal(menuOpen, false);
  assert.ok(quizMenu.classList.contains('hidden'));
  assert.ok(overlay.classList.contains('hidden'));
  const y = current.y;
  tick(1000);
  assert.equal(current.y, y + 1, 'el reloj del juego vuelve a correr');
});

test('tras el quiz las teclas de juego esperan el bloqueo de reanudar', async () => {
  openQuiz(0);
  press('Digit2');
  quizTick(QUIZ_RESULT_MS);
  const x = current.x;
  press('ArrowLeft');
  assert.equal(current.x, x, 'ignorada justo después');
  await sleep(RESUME_LOCK_MS + 100);
  press('ArrowLeft');
  assert.equal(current.x, x - 1, 'pasado el bloqueo vuelve a mover');
});

test('al terminar el quiz la barra queda vacía y E no abre ningún menú', () => {
  openQuiz(0);
  press('Digit2');
  quizTick(QUIZ_RESULT_MS);
  press('KeyE');
  assert.equal(menuOpen, false);
  assert.ok(abilityMenu.classList.contains('hidden'));
  assert.ok(quizMenu.classList.contains('hidden'));
});

test('reiniciar durante el quiz lo limpia y no deja el contador corriendo', () => {
  openQuiz(0);
  restartBtn.click();
  cancelAnimationFrame(animId);
  assert.equal(quizOpen, false);
  assert.equal(menuOpen, false);
  assert.equal(quizResultLeft, -1);
  assert.ok(quizMenu.classList.contains('hidden'));
  const left = quizLeft;
  quizTick(5000);
  assert.equal(quizLeft, left, 'quizTick no hace nada sin quiz');
});

test('reiniciar con el resultado a la vista también lo limpia', () => {
  openQuiz(0);
  press('Digit2');
  restartBtn.click();
  cancelAnimationFrame(animId);
  assert.equal(quizOpen, false);
  assert.equal(quizResultLeft, -1);
  assert.ok(quizMenu.classList.contains('hidden'));
  assert.ok(overlay.classList.contains('hidden'));
});
