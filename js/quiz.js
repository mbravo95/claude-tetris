// Quiz ability: bank of JavaScript questions (read-only).
'use strict';

// answer = index (0-3) of the correct option
const QUIZ_QUESTIONS = [
  { q: '¿Qué devuelve typeof null?', options: ['null', 'object', 'undefined', 'number'], answer: 1 },
  { q: '¿Cuál es el resultado de 0.1 + 0.2 === 0.3?', options: ['true', 'false', 'NaN', 'Error'], answer: 1 },
  { q: '¿Qué palabra clave declara una constante?', options: ['var', 'let', 'const', 'static'], answer: 2 },
  { q: '¿Qué devuelve [1, 2, 3].length?', options: ['2', '3', '4', 'undefined'], answer: 1 },
  { q: '¿Qué método agrega un elemento al final de un array?', options: ['push', 'pop', 'shift', 'unshift'], answer: 0 },
  { q: '¿Qué devuelve "5" + 3?', options: ['8', '53', 'NaN', 'Error'], answer: 1 },
  { q: '¿Qué devuelve "5" - 3?', options: ['53', '2', 'NaN', 'Error'], answer: 1 },
  { q: '¿Cuál de estos valores es falsy?', options: ['"0"', '[]', '0', '{}'], answer: 2 },
  { q: '¿Qué operador compara valor y tipo sin conversión?', options: ['==', '=', '===', '!='], answer: 2 },
  { q: '¿Qué método convierte un string JSON en un objeto?', options: ['JSON.stringify', 'JSON.parse', 'JSON.object', 'JSON.decode'], answer: 1 },
  { q: '¿Qué devuelve Array.isArray([])?', options: ['true', 'false', 'undefined', 'object'], answer: 0 },
  { q: '¿Qué método de array devuelve un nuevo array con los elementos que cumplen una condición?', options: ['map', 'filter', 'reduce', 'find'], answer: 1 },
  { q: '¿Qué devuelve typeof undefined?', options: ['null', 'object', 'undefined', 'string'], answer: 2 },
  { q: '¿Cómo se escribe una función flecha que suma 1?', options: ['x -> x + 1', 'x => x + 1', 'function => x + 1', 'x = x + 1'], answer: 1 },
  { q: '¿Qué devuelve NaN === NaN?', options: ['true', 'false', 'undefined', 'Error'], answer: 1 },
  { q: '¿Qué método une los elementos de un array en un string?', options: ['concat', 'split', 'join', 'merge'], answer: 2 },
  { q: '¿Qué devuelve [10, 9, 1].sort()[0] sin función de comparación?', options: ['1', '9', '10', 'undefined'], answer: 0 },
  { q: '¿Qué estructura almacena pares clave-valor con claves de cualquier tipo?', options: ['Set', 'Map', 'Array', 'WeakRef'], answer: 1 },
  { q: '¿Qué devuelve Math.max()?', options: ['0', 'NaN', 'Infinity', '-Infinity'], answer: 3 },
  { q: '¿Qué hace el operador ?? (nullish coalescing)?', options: ['Devuelve el derecho si el izquierdo es null o undefined', 'Devuelve el derecho si el izquierdo es falsy', 'Compara dos valores', 'Convierte a booleano'], answer: 0 },
];

// ---- Quiz ability logic ----
// The game's rAF is cancelled while the ability menu is open, so the quiz runs its own
// countdown. quizTick(dt) holds all the logic; quizFrame() only feeds it real time.
function renderQuizTimer() {
  quizTimerEl.textContent = String(Math.max(0, Math.ceil(quizLeft / 1000)));
  quizTimerEl.classList.toggle('low', quizLeft <= 3000);
}

function startQuiz() {
  quizQuestion = QUIZ_QUESTIONS[Math.floor(Math.random() * QUIZ_QUESTIONS.length)];
  quizOpen = true;
  quizLeft = QUIZ_MS;
  quizResultLeft = -1;
  quizQuestionEl.textContent = quizQuestion.q;
  quizOptions.forEach((btn, i) => {
    btn.querySelector('span').textContent = quizQuestion.options[i];
    btn.classList.remove('correct', 'wrong');
    btn.disabled = false;
  });
  quizResultEl.textContent = '';
  renderQuizTimer();
  abilityMenu.classList.add('hidden');
  quizMenu.classList.remove('hidden');
  quizLast = performance.now();
  quizAnimId = requestAnimationFrame(quizFrame);
  return true;
}

// choice = option index 0-3, or -1 when the time ran out. Ignored once answered.
function answerQuiz(choice) {
  if (!quizOpen || quizResultLeft >= 0) return;
  const hit = choice === quizQuestion.answer;
  if (hit) {
    score += QUIZ_BONUS_PER_LEVEL * level;
    updateHUD();
  }
  quizResultLeft = QUIZ_RESULT_MS;
  quizOptions.forEach((btn, i) => {
    btn.disabled = true;
    if (i === quizQuestion.answer) btn.classList.add('correct');
    else if (i === choice) btn.classList.add('wrong');
  });
  if (hit) quizResultEl.textContent = `¡Correcto! +${QUIZ_BONUS_PER_LEVEL * level}`;
  else quizResultEl.textContent = choice < 0 ? '¡Se acabó el tiempo!' : 'Incorrecto';
}

function quizTick(dt) {
  if (!quizOpen) return;
  if (quizResultLeft >= 0) {
    quizResultLeft -= dt;
    if (quizResultLeft <= 0) finishQuiz();
    return;
  }
  quizLeft -= dt;
  renderQuizTimer();
  if (quizLeft <= 0) answerQuiz(-1);
}

function quizFrame(now) {
  const dt = now - quizLast;
  quizLast = now;
  quizTick(dt);
  if (quizOpen) quizAnimId = requestAnimationFrame(quizFrame);
}

// Drops any quiz in progress without resuming the game (used by init()).
function resetQuiz() {
  cancelAnimationFrame(quizAnimId);
  quizOpen = false;
  quizLeft = 0;
  quizQuestion = null;
  quizResultLeft = -1;
  quizMenu.classList.add('hidden');
}

function finishQuiz() {
  cancelAnimationFrame(quizAnimId);
  quizOpen = false;
  quizMenu.classList.add('hidden');
  inputLockUntil = performance.now() + RESUME_LOCK_MS; // same grace period as resuming from pause
  closeAbilityMenu(); // un-pauses the game
}
