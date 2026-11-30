/**
 * app.js
 * Inicialización de la interfaz y eventos de la cuadrícula de la tabla periódica.
 *
 * Responsabilidades de este archivo:
 *  - Construir la cuadrícula de 18 columnas x 7 filas.
 *  - Pintar cada casilla con el color de su familia química.
 *  - Mostrar celdas "placeholder" para elementos que aún no están en
 *    src/data/elements.js (actualmente solo hay 10 de 118 elementos).
 *  - Abrir el panel de detalle (modal) al hacer clic en un elemento.
 *  - Manejar el cambio de modo de juego desde la navegación superior.
 */

// Mapa de categoría química -> clase CSS (ver styles.css)
const CATEGORY_CLASS_MAP = {
  "Alcalinos": "cat-alcalinos",
  "Alcalinotérreos": "cat-alcalinotereos",
  "Metales de transición": "cat-transicion",
  "Metales post-transición": "cat-post-transicion",
  "Metaloides": "cat-metaloides",
  "No metales": "cat-no-metales",
  "Halógenos": "cat-halogenos",
  "Gases nobles": "cat-gases-nobles",
  "Lantánidos": "cat-lantanidos",
  "Actínidos": "cat-actinidos"
};

const TOTAL_ELEMENTS = 118;
const TOTAL_GROUPS = 18;
const TOTAL_PERIODS = 9;

let elementsByAtomicNumber = {};

function indexElements(elementList) {
  elementsByAtomicNumber = {};
  elementList.forEach((el) => {
    elementsByAtomicNumber[el.atomicNumber] = el;
  });
}

function buildPeriodicTable() {
  const table = document.getElementById("periodic-table");
  table.innerHTML = "";

  for (let period = 1; period <= TOTAL_PERIODS; period++) {
    for (let group = 1; group <= TOTAL_GROUPS; group++) {
      const el = findElementByPosition(group, period);
      const isLanthanideRef = !el && group === 3 && period === 6;
      const isActinideRef = !el && group === 3 && period === 7;

      // Si no hay elemento en esta posición y tampoco es una de las dos
      // celdas de referencia ("57-71" / "89-103"), no dibujamos nada: así
      // no quedan casillas grises marcando huecos de la cuadrícula que
      // nunca se usan (por ejemplo, casi toda la fila 1 o las columnas de
      // metales de transición en los periodos 2 y 3).
      if (!el && !isLanthanideRef && !isActinideRef) {
        continue;
      }

      const cell = document.createElement(el ? "button" : "div");

      cell.style.gridColumn = String(group);
      cell.style.gridRow = String(period);

      // Separa visualmente la fila de lantánidos (period 8) del resto de
      // la tabla, como en cualquier tabla periódica impresa.
      if (period === 8) {
        cell.style.marginTop = "14px";
      }

      if (el) {
        cell.className = `element-cell ${CATEGORY_CLASS_MAP[el.category] || ""}`;
        cell.setAttribute("data-atomic-number", el.atomicNumber);
        cell.setAttribute("aria-label", `${el.name} (${el.symbol})`);
        cell.innerHTML = `
          <span class="cell-number">${el.atomicNumber}</span>
          <span class="cell-symbol">${el.symbol}</span>
          <span class="cell-name">${el.atomicMass}</span>
        `;
        cell.addEventListener("click", () => handleCellClick(el, cell));
      } else if (isLanthanideRef) {
        cell.className = "element-cell placeholder f-block-reference";
        cell.textContent = "57-71";
        cell.setAttribute("aria-hidden", "true");
      } else {
        cell.className = "element-cell placeholder f-block-reference";
        cell.textContent = "89-103";
        cell.setAttribute("aria-hidden", "true");
      }

      table.appendChild(cell);
    }
  }
}

function findElementByPosition(group, period) {
  return Object.values(elementsByAtomicNumber).find(
    (el) => el.group === group && el.period === period
  );
}

function buildLegend() {
  const table = document.getElementById("periodic-table");
  const legend = document.createElement("div");
  legend.id = "legend";
  legend.className = "legend";

  Object.entries(CATEGORY_CLASS_MAP).forEach(([label, className]) => {
    const item = document.createElement("button");
    item.type = "button";
    item.className = "legend-item";
    item.innerHTML = `<span class="legend-swatch ${className}"></span>${label}`;
    item.addEventListener("mouseenter", () => highlightCategory(className));
    item.addEventListener("mouseleave", clearCategoryHighlight);
    legend.appendChild(item);
  });

  table.appendChild(legend);
}


// Al pasar el cursor sobre un botón de la leyenda: los elementos de esa
// familia se quedan a color y el resto de la tabla se pone en gris.
function highlightCategory(className) {
  const cells = document.querySelectorAll("#periodic-table .element-cell[data-atomic-number]");
  cells.forEach((cell) => {
    cell.classList.toggle("dimmed", !cell.classList.contains(className));
  });
}

function clearCategoryHighlight() {
  const cells = document.querySelectorAll("#periodic-table .element-cell.dimmed");
  cells.forEach((cell) => cell.classList.remove("dimmed"));
}

// Modos en los que NO queremos que se abra la ficha de detalle al hacer
// clic: en Contrarreloj, Alquimia, Trivia, Ahorcado, Chistes Químicos y Historia
// el clic se usa para responder al reto
// (encontrar un elemento / encadenar una molécula), y en Trivia para
// responder la adivinanza — en ninguno de los tres se debe interrumpir
// con la ficha de datos.
const MODES_WITHOUT_DETAIL_CARD = ["speedrun", "alquimia", "trivia", "ahorcado", "Chistes-quimicos", "Historia"];

function handleCellClick(el, cellEl) {
  const currentMode = window.GameEngine ? window.GameEngine.state.currentMode : "free-play";

  if (MODES_WITHOUT_DETAIL_CARD.includes(currentMode)) {
    if (currentMode === "speedrun" && window.GameEngine && typeof window.GameEngine.checkSpeedrunClick === "function") {
      window.GameEngine.checkSpeedrunClick(el, cellEl);
    } /*Modo Speed*/
    if (currentMode === "alquimia" && window.GameEngine && typeof window.GameEngine.checkAlquimiaClick === "function") {
      window.GameEngine.checkAlquimiaClick(el, cellEl);
    } /*Modo Alquimia*/
    if (currentMode === "trivia" && window.GameEngine && typeof window.GameEngine.checkTriviaClick === "function") {
      window.GameEngine.checkTriviaClick(el, cellEl);
    } /*Modo Trivia*/
    return;
    return;
  }

  openElementModal(el.atomicNumber);
}

function openElementModal(atomicNumber) {
  const el = elementsByAtomicNumber[atomicNumber];
  if (!el) return;

  document.getElementById("modal-atomic-number").textContent = `#${el.atomicNumber}`;
  document.getElementById("modal-symbol").textContent = el.symbol;
  document.getElementById("modal-name").textContent = el.name;
  document.getElementById("modal-category").textContent = el.category;
  document.getElementById("modal-mass").textContent = `${el.atomicMass} u`;
  document.getElementById("modal-density").textContent =
    el.density === null || el.density === undefined
      ? "Sin dato confiable"
      : `${el.density} g/cm³`;
  document.getElementById("modal-electronegativity").textContent =
    el.electronegativity === null || el.electronegativity === undefined
      ? "No hay datos"
      : el.electronegativity;
  document.getElementById("modal-electron-config").textContent = el.electronConfig.join(", ");
  document.getElementById("modal-radioactive").textContent = el.radioactive ? "Sí" : "No";
  document.getElementById("modal-heavyMetal").textContent = el.heavyMetal ? "Sí" : "No";
  document.getElementById("modal-state").textContent = el.state;
  document.getElementById("modal-discoverer").textContent = el.discoverer;
  document.getElementById("modal-discovery-year").textContent = el.discoveryYear;
  document.getElementById("modal-funfact").textContent = el.funFact;
  document.getElementById("modal-everyday-use").textContent = el.everydayUse;

  const modal = document.getElementById("element-modal");
  modal.hidden = false;
  modal.setAttribute("aria-hidden", "false");

  // Punto de enganche para el modo Exploración Libre: reproducir sonido del elemento.
  if (window.GameEngine && typeof window.GameEngine.playElementSound === "function") {
    window.GameEngine.playElementSound(el);
  }
}

function closeElementModal() {
  const modal = document.getElementById("element-modal");
  modal.hidden = true;
  modal.setAttribute("aria-hidden", "true");
}

function setupModeNav() {
  const buttons = document.querySelectorAll(".mode-btn");
  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      buttons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      // Si venías de Exploración Libre con la ficha de un elemento abierta,
      // ciérrala al cambiar de modo para no arrastrarla a Contrarreloj/Alquimia/Trivia.
      closeElementModal();
      const mode = btn.getAttribute("data-mode");
      if (window.GameEngine && typeof window.GameEngine.setMode === "function") {
        window.GameEngine.setMode(mode);
      }
    });
  });
}

function setupTriviaButton() {
  const btn = document.getElementById("ai-challenge-btn");
  if (!btn) return;
  btn.addEventListener("click", () => {
    if (window.GameEngine && typeof window.GameEngine.startTriviaGame === "function") {
      window.GameEngine.startTriviaGame();
    }
  });
}

const STATE_LEGEND_ITEMS = [
  { label: "Gaseoso", emoji: "💨", color: "#acddecb9", predicate: (el) => el.state === "Gaseoso" },
  { label: "Líquido", emoji: "💧", color: "#9fa6ecb2", predicate: (el) => el.state === "Líquido" },
  { label: "Sólido", emoji: "💎", color: "#65bb7aa6", predicate: (el) => el.state === "Sólido" },
  { label: "Radiactivo", emoji: "☢️", color: "#f5f0abb6", predicate: (el) => el.radioactive }
  /*{ label: "Desconocido", predicate: (el) => el.state === "Desconocido" },*/
  /*{ label: "Metales pesados", predicate: (el) => el.heavyMetal }*/
];

function highlightByPredicate(predicate, emoji, color) {
  const cells = document.querySelectorAll("#periodic-table .element-cell[data-atomic-number]");
  cells.forEach((cell) => {
    const atomicNumber = Number(cell.getAttribute("data-atomic-number"));
    const el = elementsByAtomicNumber[atomicNumber];
    const matches = predicate(el);
    cell.classList.toggle("dimmed", !matches);
    if (matches) {
      cell.setAttribute("data-hover-badge", emoji);
      cell.style.background = color;
    } else {
      cell.removeAttribute("data-hover-badge");
    }
  });
}

function clearStateHighlight() {
  clearCategoryHighlight();
  document.querySelectorAll("#periodic-table .element-cell[data-hover-badge]").forEach((cell) => {
    cell.removeAttribute("data-hover-badge");
    cell.style.background = "";
  });
}

function buildStateLegend() {
  const table = document.getElementById("periodic-table");
  const stateLegend = document.createElement("div");
  stateLegend.id = "state-legend";
  stateLegend.className = "state-legend";

  STATE_LEGEND_ITEMS.forEach(({ label, emoji, color, predicate }) => {
    const item = document.createElement("button");
    item.type = "button";
    item.className = "state-legend-item";
    item.textContent = `${emoji} ${label}`;
    item.addEventListener("mouseenter", () => highlightByPredicate(predicate, emoji, color));
    item.addEventListener("mouseleave", clearStateHighlight);
    stateLegend.appendChild(item);
  });

  table.appendChild(stateLegend);
}

/* Modo timer */
function buildSpeedrunControls() {
  const table = document.getElementById("periodic-table");
  if (!table) return;

  const container = document.createElement("div");
  container.className = "speedrun-controls";
  container.innerHTML = `
    <button id="start-speedrun-btn" class="ai-btn" hidden>▶</button>
    <div id="combo-bar-container" class="combo-bar-container" hidden>
      <div id="combo-bar-fill" class="combo-bar-fill"></div>
    </div>
  `;
  table.appendChild(container);

  document.getElementById("start-speedrun-btn").addEventListener("click", () => {
    document.getElementById("start-speedrun-btn").hidden = true;
    if (window.GameEngine && typeof window.GameEngine.startSpeedrun === "function") {
      window.GameEngine.startSpeedrun();
    }
  });
}

function setupSpeedrunMenu() {
  const menuBtn = document.getElementById("speedrun-menu-btn");
  const dropdown = document.getElementById("speedrun-menu-dropdown");
  const pauseBtn = document.getElementById("speedrun-pause-btn");
  const resetBtn = document.getElementById("speedrun-reset-btn");
  const endBtn = document.getElementById("speedrun-end-btn");

  if (menuBtn && dropdown) {
    menuBtn.addEventListener("click", () => {
      dropdown.hidden = !dropdown.hidden;
    });
  }
  if (pauseBtn) {
    pauseBtn.addEventListener("click", () => {
      if (window.GameEngine && typeof window.GameEngine.togglePause === "function") {
        window.GameEngine.togglePause();
      }
      if (dropdown) dropdown.hidden = true;
    });
  }
  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      if (window.GameEngine && typeof window.GameEngine.resetSpeedrun === "function") {
        window.GameEngine.resetSpeedrun();
      }
      if (dropdown) dropdown.hidden = true;
    });
  }
  if (endBtn) {
    endBtn.addEventListener("click", () => {
      if (window.GameEngine && typeof window.GameEngine.endSpeedrun === "function") {
        window.GameEngine.endSpeedrun();
      }
      if (dropdown) dropdown.hidden = true;
    });
  }
}

/* ---------- Alquimia ---------- */
function buildAlquimiaTray() {
  const table = document.getElementById("periodic-table");
  if (!table) return;

  const tray = document.createElement("div");
  tray.id = "alquimia-tray";
  tray.className = "alquimia-tray";
  tray.hidden = true;

  const messageBox = document.createElement("div");
  messageBox.className = "alquimia-message-box";

  const text = document.createElement("p");
  text.id = "alquimia-selection-text";
  text.className = "alquimia-selection-text";
  text.textContent = "Haz clic en un elemento; usa el teclado si necesitas más de uno.";
  messageBox.appendChild(text);

  const undoBtn = document.createElement("button");
  undoBtn.id = "alquimia-undo-btn";
  undoBtn.className = "alquimia-undo-btn";
  undoBtn.setAttribute("aria-label", "Borrar último paso");
  undoBtn.textContent = "⌫";
  undoBtn.addEventListener("click", () => {
    if (window.GameEngine && typeof window.GameEngine.undoAlquimiaStep === "function") {
      window.GameEngine.undoAlquimiaStep();
    }
  });
  messageBox.appendChild(undoBtn);

  tray.appendChild(messageBox);

  const controlsBox = document.createElement("div");
  controlsBox.className = "alquimia-controls-box";

  const keypad = document.createElement("div");
  keypad.className = "alquimia-keypad";
  for (let digit = 1; digit <= 9; digit++) {
    const btn = document.createElement("button");
    btn.className = "keypad-btn";
    btn.textContent = String(digit);
    btn.addEventListener("click", () => {
      if (window.GameEngine && typeof window.GameEngine.setAlquimiaCount === "function") {
        window.GameEngine.setAlquimiaCount(digit);
      }
    });
    keypad.appendChild(btn);
  }
  controlsBox.appendChild(keypad);

  const craftBtn = document.createElement("button");
  craftBtn.id = "alquimia-craft-btn";
  craftBtn.className = "craft-btn";
  craftBtn.textContent = "⚗ Crear";
  craftBtn.addEventListener("click", () => {
    if (window.GameEngine && typeof window.GameEngine.craftAlquimiaCompound === "function") {
      window.GameEngine.craftAlquimiaCompound();
    }
  });
    controlsBox.appendChild(craftBtn);

  const playBtn = document.createElement("button");
  playBtn.id = "alquimia-play-btn";
  playBtn.className = "craft-btn";
  playBtn.textContent = "▶ Jugar";
  playBtn.addEventListener("click", () => {
    if (window.GameEngine && typeof window.GameEngine.startAlquimiaQuiz === "function") {
      window.GameEngine.startAlquimiaQuiz();
    }
  });

  controlsBox.appendChild(playBtn);

  const menuWrapper = document.createElement("div");
  menuWrapper.className = "alquimia-menu-wrapper";

  const menuBtn = document.createElement("button");
  menuBtn.id = "alquimia-menu-btn";
  menuBtn.className = "menu-btn";
  menuBtn.setAttribute("aria-label", "Menú de Alquimia");
  menuBtn.textContent = "☰";
  menuWrapper.appendChild(menuBtn);

  const menuDropdown = document.createElement("div");
  menuDropdown.id = "alquimia-menu-dropdown";
  menuDropdown.className = "speedrun-menu-dropdown";
  menuDropdown.hidden = true;

  const resetBtn = document.createElement("button");
  resetBtn.id = "alquimia-reset-btn";
  resetBtn.className = "menu-option";
  resetBtn.textContent = "🔄 Reiniciar";
  menuDropdown.appendChild(resetBtn);

  const endBtn = document.createElement("button");
  endBtn.id = "alquimia-end-btn";
  endBtn.className = "menu-option";
  endBtn.textContent = "⏹ Terminar";
  menuDropdown.appendChild(endBtn);

  menuWrapper.appendChild(menuDropdown);
  controlsBox.appendChild(menuWrapper);

  menuBtn.addEventListener("click", () => {
    menuDropdown.hidden = !menuDropdown.hidden;
  });
  resetBtn.addEventListener("click", () => {
    if (window.GameEngine && typeof window.GameEngine.resetAlquimiaQuiz === "function") {
      window.GameEngine.resetAlquimiaQuiz();
    }
    menuDropdown.hidden = true;
  });
  endBtn.addEventListener("click", () => {
    if (window.GameEngine && typeof window.GameEngine.endAlquimiaQuiz === "function") {
      window.GameEngine.endAlquimiaQuiz();
    }
    menuDropdown.hidden = true;
  });

  tray.appendChild(controlsBox);

  table.appendChild(tray);
}

/*-------------Trivia ----------------*/
function buildTriviaPanel() {
  const aiBtn = document.getElementById("ai-challenge-btn");
  if (!aiBtn || document.getElementById("trivia-panel")) return;

  const panel = document.createElement("div");
  panel.id = "trivia-panel";
  panel.className = "trivia-panel";
  panel.hidden = true;

  const periodicTable = document.getElementById("periodic-table");
  if (periodicTable) {
    periodicTable.insertBefore(panel, periodicTable.firstChild);
  } else {
    aiBtn.parentNode.insertBefore(panel, aiBtn);
  }

  const topRow = document.createElement("div");
  topRow.className = "trivia-panel-top";

  const riddleText = document.createElement("p");
  riddleText.id = "trivia-riddle-text";
  riddleText.className = "trivia-riddle-text";
  riddleText.textContent = "Presiona \"Generar Reto IA\" para comenzar una partida de 6 acertijos.";
  topRow.appendChild(riddleText);
  topRow.appendChild(aiBtn);

  const bottomRow = document.createElement("div");
  bottomRow.className = "trivia-panel-bottom";

  const timeBlock = document.createElement("div");
  timeBlock.className = "trivia-time-block";
  timeBlock.innerHTML = `<span class="status-label">Tiempo</span><span id="trivia-time-value" class="status-value">0:00</span>`;
  bottomRow.appendChild(timeBlock);

  const hintBtn = document.createElement("button");
  hintBtn.id = "trivia-hint-btn";
  hintBtn.className = "craft-btn";
  hintBtn.textContent = "💡 Pista (3)";
  hintBtn.addEventListener("click", () => {
    if (window.GameEngine && typeof window.GameEngine.useTriviaHint === "function") {
      window.GameEngine.useTriviaHint();
    }
  });
  bottomRow.appendChild(hintBtn);

  const menuWrapper = document.createElement("div");
  menuWrapper.className = "alquimia-menu-wrapper";

  const menuBtn = document.createElement("button");
  menuBtn.id = "trivia-menu-btn";
  menuBtn.className = "menu-btn";
  menuBtn.setAttribute("aria-label", "Menú de Trivia");
  menuBtn.textContent = "☰";
  menuWrapper.appendChild(menuBtn);

  const menuDropdown = document.createElement("div");
  menuDropdown.id = "trivia-menu-dropdown";
  menuDropdown.className = "speedrun-menu-dropdown";
  menuDropdown.hidden = true;

  const pauseBtn = document.createElement("button");
  pauseBtn.id = "trivia-pause-btn";
  pauseBtn.className = "menu-option";
  pauseBtn.textContent = "⏸ Pausa";
  menuDropdown.appendChild(pauseBtn);

  const resetBtn = document.createElement("button");
  resetBtn.id = "trivia-reset-btn";
  resetBtn.className = "menu-option";
  resetBtn.textContent = "🔄 Reiniciar";
  menuDropdown.appendChild(resetBtn);

  const endBtn = document.createElement("button");
  endBtn.id = "trivia-end-btn";
  endBtn.className = "menu-option";
  endBtn.textContent = "⏹ Terminar";
  menuDropdown.appendChild(endBtn);

  menuWrapper.appendChild(menuDropdown);
  bottomRow.appendChild(menuWrapper);

  panel.appendChild(topRow);
  panel.appendChild(bottomRow);

  menuBtn.addEventListener("click", () => {
    menuDropdown.hidden = !menuDropdown.hidden;
  });
  pauseBtn.addEventListener("click", () => {
    if (window.GameEngine && typeof window.GameEngine.toggleTriviaPause === "function") {
      window.GameEngine.toggleTriviaPause();
    }
    menuDropdown.hidden = true;
  });
  resetBtn.addEventListener("click", () => {
    if (window.GameEngine && typeof window.GameEngine.resetTriviaGame === "function") {
      window.GameEngine.resetTriviaGame();
    }
    menuDropdown.hidden = true;
  });
  endBtn.addEventListener("click", () => {
    if (window.GameEngine && typeof window.GameEngine.endTriviaGame === "function") {
      window.GameEngine.endTriviaGame();
    }
    menuDropdown.hidden = true;
  });
}
/* ----------Fin Trivia ---------- */

/*-------------Ahorcado ----------------*/
function buildHangmanPanel() {
  const keyboard = document.getElementById("hangman-keyboard");
  if (!keyboard || keyboard.dataset.built) return;
  keyboard.dataset.built = "true";

  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  letters.split("").forEach((letter) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "hangman-key";
    btn.textContent = letter;
    btn.addEventListener("click", () => {
      if (window.GameEngine && typeof window.GameEngine.guessHangmanLetter === "function") {
        window.GameEngine.guessHangmanLetter(letter, btn);
      }
    });
    keyboard.appendChild(btn);
  });

  const backBtn = document.getElementById("hangman-back-btn");
  if (backBtn) {
    backBtn.addEventListener("click", () => {
      if (window.GameEngine && typeof window.GameEngine.endHangmanGame === "function") {
        window.GameEngine.endHangmanGame();
      }
    });
  }

  document.querySelectorAll("#hangman-category-picker .hangman-category-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const categoryKey = btn.dataset.category || null;
      if (window.GameEngine && typeof window.GameEngine.startHangmanRun === "function") {
        window.GameEngine.startHangmanRun(categoryKey);
      }
    });
  });

  const playAgainBtn = document.getElementById("hangman-play-again-btn");
  if (playAgainBtn) {
    playAgainBtn.addEventListener("click", () => {
      if (window.GameEngine && typeof window.GameEngine.resetHangmanGame === "function") {
        window.GameEngine.resetHangmanGame();
      }
    });
  }

  const menuBtn = document.getElementById("hangman-menu-btn");
  const menuDropdown = document.getElementById("hangman-menu-dropdown");
  const resetBtn = document.getElementById("hangman-reset-btn");
  const endBtn = document.getElementById("hangman-end-btn");

  if (menuBtn && menuDropdown) {
    menuBtn.addEventListener("click", () => {
      menuDropdown.hidden = !menuDropdown.hidden;
    });
  }
  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      if (window.GameEngine && typeof window.GameEngine.resetHangmanGame === "function") {
        window.GameEngine.resetHangmanGame();
      }
      if (menuDropdown) menuDropdown.hidden = true;
    });
  }
  if (endBtn) {
    endBtn.addEventListener("click", () => {
      if (window.GameEngine && typeof window.GameEngine.endHangmanGame === "function") {
        window.GameEngine.endHangmanGame();
      }
      if (menuDropdown) menuDropdown.hidden = true;
    });
  }
}
/* ----------Fin Ahorcado ---------- */

/*-------------Chistes ----------------*/
function buildJokesPanel() {
  const nextBtn = document.getElementById("jokes-next-btn");
  if (!nextBtn || nextBtn.dataset.built) return;
  nextBtn.dataset.built = "true";

  nextBtn.addEventListener("click", () => {
    if (window.GameEngine && typeof window.GameEngine.showNextJoke === "function") {
      window.GameEngine.showNextJoke();
    }
  });

  const revealBtn = document.getElementById("jokes-reveal-btn");
  if (revealBtn) {
    revealBtn.addEventListener("click", () => {
      if (window.GameEngine && typeof window.GameEngine.revealJokePunchline === "function") {
        window.GameEngine.revealJokePunchline();
      }
    });
  }

  document.querySelectorAll("#jokes-reactions .jokes-reaction-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (window.GameEngine && typeof window.GameEngine.reactToJoke === "function") {
        window.GameEngine.reactToJoke(btn.dataset.reaction);
      }
    });
  });

  const listToggleBtn = document.getElementById("jokes-list-toggle");
  if (listToggleBtn) {
    listToggleBtn.addEventListener("click", () => {
      if (window.GameEngine && typeof window.GameEngine.toggleJokesList === "function") {
        window.GameEngine.toggleJokesList();
      }
    });
  }
}
/* ----------Fin Chistes ---------- */

/*-------------Historia ----------------*/
function buildHistoriaPanel() {
  const panel = document.getElementById("historia-panel");
  if (!panel || panel.dataset.built) return;
  panel.dataset.built = "true";

  document.querySelectorAll(".historia-filter-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (window.GameEngine && typeof window.GameEngine.filterHistoriaEvents === "function") {
        window.GameEngine.filterHistoriaEvents(btn.dataset.filter);
      }
    });
  });
}
/* ----------Fin Historia ---------- */

/* FunFcat Panel */
function buildFunFactPanel() {
  const table = document.getElementById("periodic-table");
  const panel = document.createElement("div");
  panel.id = "fun-fact-panel";
  panel.className = "fun-fact-panel";
  panel.innerHTML = `
    <span class="atom-icon">⚛️</span>
    <p id="fun-fact-text" class="fun-fact-text"></p>
  `;
  table.appendChild(panel);

  showRandomFunFact(); /*Muestra el primer fun fact al cargar la página*/
}

function showRandomFunFact() {
  const textEl = document.getElementById("fun-fact-text");
  if (!textEl) return;
  const list = Object.values(elementsByAtomicNumber);
  const randomEl = list[Math.floor(Math.random() * list.length)];
  textEl.style.opacity = 0;
  setTimeout(() => {
    textEl.textContent = `${randomEl.symbol}: ${randomEl.funFact}`;
    textEl.style.opacity = 1;
  }, 300);
}

/* Inicializar las funciones*/
function init() {
  const data = (typeof elements !== "undefined" && elements) || window.elements || [];
  indexElements(data);
  buildPeriodicTable();
  buildLegend();
  setupModeNav();
  buildStateLegend();
  buildFunFactPanel();
  buildSpeedrunControls();
  setupSpeedrunMenu();
  buildAlquimiaTray();
  setupTriviaButton();
  buildTriviaPanel();
  buildHangmanPanel();
  buildJokesPanel();
  buildHistoriaPanel();

  document.getElementById("modal-close-btn").addEventListener("click", closeElementModal);

  console.info(
    `Tabla Periódica Interactiva: ${data.length}/${TOTAL_ELEMENTS} elementos cargados.`
  );
}

document.addEventListener("DOMContentLoaded", init);

