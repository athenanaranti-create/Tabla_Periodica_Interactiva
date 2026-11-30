/**
 * trivia.js
 * "Trivia": arma un acertijo corto sobre un elemento al
 * azar usando los datos que ya existen en elements.js (número atómico,
 * configuración electrónica y dato curioso). Sustituye temporalmente a una
 * llamada real a la API de Claude, que requeriría un backend propio para
 * no exponer la API key en el navegador.
 */
const Trivia = (function () {
  function pickRandomElement() {
    const pool = (typeof elements !== "undefined" && elements) || window.elements || [];
    if (!pool.length) return null;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function buildRiddle(el) {
    const config = el.electronConfig.join(", ");
    return {
      atomicNumber: el.atomicNumber,
      text: `Tengo número atómico ${el.atomicNumber}, mi configuración electrónica es ${config}. Aquí va una pista: ${el.funFact} ¿Qué elemento soy?`
    };
  }

  function generateChallenge() {
    const el = pickRandomElement();
    if (!el) return null;
    return buildRiddle(el);
  }

  return { generateChallenge };
})();

window.Trivia = Trivia;