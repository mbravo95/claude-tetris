# SPEC 01 — Quiz instantáneo como sexta habilidad de energía

> **Status:** Implementado
> **Depends on:** Ninguna (extiende las habilidades de energía ya existentes en `js/abilities.js`)
> **Date:** 2026-12-15
> **Objective:** Agregar una sexta habilidad «Quiz» que, con la barra de energía llena, pausa el juego y plantea una pregunta de JavaScript de 4 opciones con 10 s de límite, y suma `500 × nivel` puntos si se acierta.

---

## Alcance

**Dentro:**

- Sexta entrada en `ABILITIES` (botón 6 del menú de habilidades, tecla `6`).
- Panel de quiz dentro de `#overlay` con la pregunta, 4 opciones, tecla `1`–`4` o clic para responder, y cuenta regresiva de 10 s.
- Banco fijo de ~20 preguntas de programación / JavaScript en español, en `js/quiz.js`.
- Bonus de puntos al acertar (`QUIZ_BONUS_PER_LEVEL × level`). Fallo o tiempo agotado: 0 puntos.
- La energía se gasta al abrir el quiz, se acierte o no.
- Pruebas nuevas en `tests/quiz.test.js` y actualización de `tests/abilities.test.js`, README y CLAUDE.md.

**Fuera de alcance (para otras specs):**

- Penalización con resta de puntos.
- Preguntas desde una API externa o editables por el usuario.
- Estadísticas de aciertos guardadas en `localStorage` (récords, rachas).
- Otras categorías de preguntas o selector de tema.
- Dificultad adaptativa según el nivel.
- Reemplazar o quitar alguna de las 5 habilidades actuales.

## Modelo de datos

```js
// js/quiz.js — banco de preguntas (solo lectura)
const QUIZ_QUESTIONS = [
  { q: '¿Qué devuelve typeof null?', options: ['null', 'object', 'undefined', 'number'], answer: 1 },
  // ... ~20 entradas; answer = índice 0–3 de la opción correcta
];

// js/config.js — constantes nuevas
const QUIZ_MS = 10000;          // tiempo límite por pregunta
const QUIZ_BONUS_PER_LEVEL = 500; // puntos de acierto = esto × level

// js/config.js — estado nuevo (let), reiniciado por init()
let quizOpen = false;   // hay un quiz en curso (menuOpen también es true)
let quizLeft = 0;       // ms restantes
let quizQuestion = null; // entrada actual del banco
let quizAnimId = 0;     // rAF propio del contador (el rAF del juego está cancelado)
```

Referencias nuevas al DOM en `js/config.js`: `quiz-menu`, `quiz-question`, `quiz-timer`, `quiz-result` y `.quiz-option` (4 botones). Cada id nuevo exige cambiar `index.html` y `js/config.js`.

Convenciones:

- `ABILITIES[5].available()` es `() => true` (siempre hay preguntas).
- El orden de carga de `index.html` pasa a: `config`, `board`, `powers`, `abilities`, `quiz`, `render`, `records`, `ui`, `main`.
- `QUIZ_QUESTIONS` no se muta; se sortea una pregunta con `Math.random()` (permite fijar el azar en pruebas con `setRandom`).

## Plan de implementación

1. **Banco y constantes.** Crear `js/quiz.js` con `QUIZ_QUESTIONS` (~20 preguntas) y agregar `QUIZ_MS`, `QUIZ_BONUS_PER_LEVEL` y las variables `quiz*` a `js/config.js`. Cargar `quiz.js` en `index.html`. Prueba manual: la página carga sin errores en consola.
2. **HTML y estilos del panel.** Agregar en `index.html` el botón `<kbd>6</kbd> Quiz` en `#ability-menu` y un `#quiz-menu` oculto (pregunta, 4 `.quiz-option`, temporizador, resultado). Estilos en `style.css` coherentes con las 4 skins y el tema claro/oscuro. Tomar las refs en `js/config.js`. Prueba manual: quitando `hidden` a mano el panel se ve bien.
3. **Lógica del quiz.** En `js/quiz.js`: `startQuiz()` (sortea pregunta, `quizOpen = true`, oculta `#ability-menu`, muestra `#quiz-menu`, arranca `quizAnimId`), `quizTick(dt)` (descuenta `quizLeft`; al llegar a 0 llama a `answerQuiz(-1)`), `answerQuiz(i)` (suma bonus si `i === answer`, muestra el resultado ~1,2 s) y `finishQuiz()` (cierra el panel y reanuda con `closeAbilityMenu()`).
4. **Integrar en `ABILITIES`.** Agregar `{ available: () => true, use: startQuiz }`. Ajustar `useAbility()` para que el quiz gaste la energía al abrirse y no cierre el menú de inmediato, y ampliar la regex de `handleMenuKey` a `[1-6]`. Prueba manual: con la barra llena, `E` → `6` abre el quiz.
5. **Teclas y clics.** En `js/ui.js`, mientras `quizOpen`, `1`–`4` responden, `Esc`/`E` no cierran el quiz (cuenta como no respondido hasta que termine el tiempo) y los clics en `.quiz-option` llaman a `answerQuiz`. `togglePause` y las teclas de juego quedan bloqueadas mientras `quizOpen`. Reiniciar (`init()`) limpia `quiz*` y cancela `quizAnimId`.
6. **Pruebas y documentación.** Crear `tests/quiz.test.js` (registrarlo en `tests/index.html`), actualizar `tests/abilities.test.js` (6 botones) y los textos de README y CLAUDE.md (6 habilidades, nuevo script, constantes y estado).

## Criterios de aceptación

- [ ] La página carga sin errores en la consola con `js/quiz.js` incluido.
- [ ] `#ability-menu` muestra 6 botones y la tecla `6` selecciona «Quiz».
- [ ] Con la barra de energía llena, `E` y luego `6` muestra `#quiz-menu` con una pregunta y 4 opciones; el juego queda pausado (la pieza no cae).
- [ ] Con `setRandom` fijo, siempre aparece la misma pregunta del banco.
- [ ] Acertar con la tecla `1`–`4` o con clic suma exactamente `500 × level` puntos (ej. nivel 3 → +1500).
- [ ] Elegir una opción incorrecta no cambia el puntaje.
- [ ] Si pasan 10 000 ms sin responder, cuenta como fallo y el puntaje no cambia.
- [ ] La energía queda en 0 tras abrir el quiz, tanto si se acierta como si se falla.
- [ ] Mientras el quiz está abierto, `P`, `Esc`, las flechas y la barra espaciadora no mueven ni pausan el juego.
- [ ] Al terminar el quiz el juego se reanuda y la pieza vuelve a caer; las teclas de juego respetan el bloqueo posterior al reanudar.
- [ ] Reiniciar durante o después de un quiz deja `quizOpen === false` y sin contador activo.
- [ ] `python3 tests/run.py` termina con código 0 con las pruebas nuevas incluidas.

## Decisiones tomadas y descartadas

- **Sí:** el quiz es la 6ª habilidad del menú de energía. Reutiliza la barra, `menuOpen` y la pausa existentes.
- **No:** reemplazar una de las 5 habilidades actuales. Se perdería funcionalidad ya probada.
- **Sí:** acierto da `500 × level` puntos; fallo y tiempo agotado dan 0. Hay riesgo real sin restar puntos.
- **No:** restar puntos al fallar. Puede bajar el puntaje y complica los récords.
- **Sí:** la energía se gasta al abrir el quiz, no según el resultado. Evita que el quiz sea gratis de intentar.
- **Sí:** banco fijo en `js/quiz.js` sobre programación / JavaScript. Sin dependencias ni red, y funciona por `file://`.
- **No:** API externa. Rompe la regla de proyecto sin dependencias.
- **Sí:** 4 opciones con teclas `1`–`4` y 10 s de límite. Es lo más rápido ("instantáneo") y coherente con el resto de los menús.
- **Sí:** contador propio (`quizAnimId` + `quizTick(dt)`), porque el rAF del juego está cancelado mientras `menuOpen`. `quizTick` se puede llamar directo en pruebas sin esperar tiempo real.
- **Sí:** el quiz no cierra con `Esc`. Si se pudiera cancelar, se cobraría la energía sin riesgo.

## Riesgos identificados

| Riesgo | Mitigación |
| ------ | ---------- |
| `useAbility()` hoy gasta energía y cierra el menú justo después de `use()`; el quiz necesita seguir abierto. | Paso 4: separar «gastar energía» de «cerrar el menú» para esta habilidad y cubrirlo con pruebas de `abilities`. |
| Dos `requestAnimationFrame` a la vez (juego y quiz) o un contador que sigue tras reiniciar. | El rAF del juego sigue cancelado mientras `menuOpen`; `init()` cancela `quizAnimId`. |
| Un `Esc` o `P` durante el quiz deja el estado a medias. | Bloquear esas teclas mientras `quizOpen` (paso 5) y probarlo. |
| Preguntas con respuesta discutible o mal indexada. | Revisar el banco a mano; una prueba verifica que cada `answer` esté entre 0 y 3 y que haya 4 opciones. |

## Lo que **no** está en esta spec

- Penalización que reste puntos.
- Preguntas desde una API externa o cargadas por el usuario.
- Estadísticas de aciertos guardadas en `localStorage`.
- Otros temas o dificultad adaptativa.
- Cambios en las otras 5 habilidades.

Cada uno de esos puntos, si se hace, va en su propia spec.
