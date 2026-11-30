/**
 * gameEngine.js
 * Lógica de puntajes, temporizadores, combos y modos de juego.
 *
 * Este archivo es un esqueleto inicial: expone el objeto global
 * `GameEngine` con el estado y los métodos que los demás modos de
 * juego (Speedrun, Alquimia, Trivia) irán utilizando conforme se
 * implementen. Por ahora cubre exploración libre (sonido de
 * elemento) y deja los "engaños"/hooks listos para las siguientes
 * iteraciones del proyecto.
 */

const GameEngine = (function () {
  let currentMode = "free-play";
  let score = 0;
  let combo = 1;
  let highScore = Number(localStorage.getItem("tp_high_score") || 0);
  let timerId = null;
  let timeRemaining = 0;
  let activeChallenge = null;

  const CHALLENGES_PER_SESSION = 5;
  let challengeIndex = 0;
  let nextComboThreshold = 80;
  let comboBarInterval = null;
  let comboBarMsLeft = 0;
  const COMBO_BAR_DURATION_MS = 10000;
  const COMBO_BAR_TICK_MS = 100;
  let isPaused = false;

  // Efectos de sonido (acierto / error / clic). Se completarán con
  // Web Audio API o Howler.js en una siguiente iteración.
  const sounds = {
    correct: null,
    incorrect: null,
    click: null
  };

  function setMode(mode) {
    currentMode = mode;
    resetRoundState();
    updateStatusBarVisibility();
  }

  function resetRoundState() {
    score = 0;
    combo = 1;
    clearInterval(timerId);
    timeRemaining = 0;
    clearInterval(triviaTimerId);
    clearTimeout(triviaAdvanceTimer);
    clearTimeout(triviaMessageTimer);
    triviaActive = false;
    triviaPaused = false;
    triviaTargetAtomicNumber = null;
    triviaElapsedSeconds = 0;
    triviaHintsUsed = 0;
    hangmanActive = false;
    hangmanRunStarted = false;
    clearTimeout(hangmanRoundAdvanceTimer);
    hangmanCategoryKey = null;
    hangmanRoundIndex = 0;
    hangmanTotalScore = 0;
    hangmanRoundResults = [];
    hangmanUsedWords = [];
    hangmanWrongCount = 0;
    hangmanGuessedLetters = new Set();
    renderStatus();
  }

  /* Para la pantalla con instrucciones flotantes*/
  let toastTimer = null;
  let toastHideTimer = null;

  function showModeToast(message, duration = 4000) {
    const panel = document.getElementById("challenge-panel");
    const text = document.getElementById("challenge-text");
    if (!panel || !text) return;

    clearTimeout(toastTimer);
    clearTimeout(toastHideTimer);

    text.textContent = message;
    panel.classList.remove("show");
    panel.hidden = false;
    void panel.offsetWidth; // fuerza el repintado antes de animar la entrada
    panel.classList.add("show");

        if (duration > 0) {
      toastTimer = setTimeout(() => {
        panel.classList.remove("show");
        toastHideTimer = setTimeout(() => {
          panel.hidden = true;
        }, 500);
      }, duration); /*Milisegundo que dura el mensaje en pantalla*/
    } 
  }

  function updateStatusBarVisibility() {
    const statusBar = document.getElementById("game-status-bar");
    const aiBtn = document.getElementById("ai-challenge-btn");
    const startSpeedrunBtn = document.getElementById("start-speedrun-btn");
    const timeStatusItem = document.getElementById("time-status-item");
    const legend = document.getElementById("legend");
    const funFactPanel = document.getElementById("fun-fact-panel");
    const stateLegend = document.getElementById("state-legend");
    const alquimiaTray = document.getElementById("alquimia-tray");
    const triviaPanel = document.getElementById("trivia-panel");
    const periodicTableWrapper = document.querySelector(".periodic-table-wrapper");
    const hangmanPanel = document.getElementById("hangman-panel");
    const jokesPanel = document.getElementById("jokes-panel");
    const historiaPanel = document.getElementById("historia-panel");

        if (!statusBar) return;

    clearTimeout(toastTimer);
    clearTimeout(toastHideTimer);
    const challengePanel = document.getElementById("challenge-panel");
    if (challengePanel) {
      challengePanel.classList.remove("show");
      challengePanel.hidden = true;
    }

    if (timeStatusItem) timeStatusItem.hidden = false;
    if (startSpeedrunBtn) startSpeedrunBtn.hidden = true;
    if (alquimiaTray) alquimiaTray.hidden = true;
    if (triviaPanel) triviaPanel.hidden = true;
    if (periodicTableWrapper) periodicTableWrapper.hidden = false;
    if (hangmanPanel) hangmanPanel.hidden = true;
    if (jokesPanel) jokesPanel.hidden = true;
    if (historiaPanel) historiaPanel.hidden = true;

    if (legend) legend.hidden = currentMode !== "free-play";
    if (stateLegend) stateLegend.hidden = currentMode !== "free-play";
    if (funFactPanel) funFactPanel.hidden = currentMode !== "free-play";
    if (currentMode === "free-play" && typeof showRandomFunFact === "function") showRandomFunFact();

    switch (currentMode) {
      case "free-play":
        statusBar.hidden = true;
        aiBtn.hidden = true;
        showModeToast("Modo Exploración Libre: haz clic en cualquier elemento para ver su información.");
        break;
      case "Historia":
        statusBar.hidden = true;
        aiBtn.hidden = true;
        if (periodicTableWrapper) periodicTableWrapper.hidden = true;
        if (historiaPanel) historiaPanel.hidden = false;
        showModeToast("Modo Historia: toca un punto de la línea del tiempo para descubrir qué pasó en cada época.");
        resetHistoriaMode();
        break;
      case "speedrun":
        statusBar.hidden = false;
        aiBtn.hidden = true;
        if (startSpeedrunBtn) startSpeedrunBtn.hidden = false;
        showModeToast("Contrarreloj: encuentra los elementos que se te pidan antes de que se acabe el tiempo.");
        setStatusItemsVisibility({ puntos: true, combo: true, record: true, hamburguesa: true });
        break;
      case "alquimia":
        statusBar.hidden = true;
        aiBtn.hidden = true;
        if (alquimiaTray) alquimiaTray.hidden = false;
        startAlquimiaExperimental();
        break;
      case "trivia":
        statusBar.hidden = true;
        if (triviaPanel) triviaPanel.hidden = false;
        setTriviaAiButtonVisible(true);
        renderTriviaTime();
        renderTriviaHintButton();
        showModeToast("Modo Trivia: genera un reto y responde haciendo clic en el elemento correcto de la tabla.");
        showTriviaMessage("Presiona \"Generar Reto\" para comenzar una partida de 6 acertijos.");
        break;
      case "ahorcado":
        statusBar.hidden = true;
        aiBtn.hidden = true;
        if (periodicTableWrapper) periodicTableWrapper.hidden = true;
        if (hangmanPanel) hangmanPanel.hidden = false;
        showModeToast("Modo Ahorcado: elige una categoría y adivina el elemento letra por letra antes de que explote.");
        showHangmanIdle();
        break;
      case "Chistes-quimicos":
        statusBar.hidden = true;
        aiBtn.hidden = true;
        if (periodicTableWrapper) periodicTableWrapper.hidden = true;
        if (jokesPanel) jokesPanel.hidden = false;
        showModeToast("Modo Chistes: toca \"Revelar respuesta\" para ver el remate de cada chiste.");
        resetJokesMode();
        break;
    }

    function setStatusItemsVisibility({ puntos, combo, record, hamburguesa }) {
      document.querySelectorAll("#game-status-bar .status-item").forEach((item) => {
        const label = item.querySelector(".status-label");
        const labelText = label ? label.textContent.trim() : "";
        if (labelText === "Puntos") item.hidden = !puntos;
        if (labelText === "Combo") item.hidden = !combo;
        if (labelText === "Record") item.hidden = !record;
      });
      const menu = document.querySelector(".status-item.status-menu");
      if (menu) menu.hidden = !hamburguesa;
    }
  }

    // ---------- Modo Contrarreloj ----------

  const CHALLENGE_POOLS = [
    { type: "category", value: "Alcalinos", label: "Alcalinos" },
    { type: "category", value: "Alcalinotérreos", label: "Alcalinotérreos" },
    { type: "category", value: "Metales de transición", label: "Metales de transición" },
    { type: "category", value: "Metales post-transición", label: "Metales post-transición" },
    { type: "category", value: "Metaloides", label: "Metaloides" },
    { type: "category", value: "No metales", label: "No metales" },
    { type: "category", value: "Halógenos", label: "Halógenos" },
    { type: "category", value: "Gases nobles", label: "Gases nobles" },
    { type: "category", value: "Lantánidos", label: "Lantánidos" },
    { type: "category", value: "Actínidos", label: "Actínidos" },
    { type: "state", value: "Gaseoso", label: "elementos Gaseosos" },
    { type: "state", value: "Líquido", label: "elementos Líquidos" },
    { type: "state", value: "Sólido", label: "elementos Sólidos" },
    { type: "radioactive", value: true, label: "elementos Radiactivos" }
  ];

  const SPEEDRUN_SECONDS = 15;

  function matchesChallengePool(el, pool) {
    if (pool.type === "category") return el.category === pool.value;
    if (pool.type === "state") return el.state === pool.value;
    if (pool.type === "radioactive") return !!el.radioactive;
    return false;
  }

  function pickChallenge() {
    const allElements = Object.values(elementsByAtomicNumber);
    const validPools = CHALLENGE_POOLS
      .map((pool) => ({
        pool,
        count: allElements.filter((el) => matchesChallengePool(el, pool)).length
      }))
      .filter((entry) => entry.count >= 2);

    if (validPools.length === 0) return null;

    const chosen = validPools[Math.floor(Math.random() * validPools.length)];
    const maxTarget = Math.min(chosen.count, 4);
    const target = 2 + Math.floor(Math.random() * (maxTarget - 1)); // entre 2 y maxTarget

    return { pool: chosen.pool, target };
  }

  function startSpeedrun() {
    resetRoundState();
    clearCellHighlights();
    startNextInstruction();
  }

  /* Modo timer */
  function startNextInstruction() {
    clearInterval(timerId);
    isPaused = false;
    updatePauseButtonLabel();

    if (challengeIndex >= CHALLENGES_PER_SESSION) {
      activeChallenge = null;
      clearInterval(comboBarInterval);
      hideComboBar();
      combo = 1;
      renderStatus();
      clearCellHighlights();
      showModeToast(`¡Partida terminada! Puntaje final: ${score}`);
      const startSpeedrunBtn = document.getElementById("start-speedrun-btn");
      if (startSpeedrunBtn) startSpeedrunBtn.hidden = false;
      return;
    }

    const challenge = pickChallenge();
    if (!challenge) return;

    challengeIndex += 1;
    clearCellHighlights();
    activeChallenge = { pool: challenge.pool, target: challenge.target, found: 0, foundIds: new Set() };
    timeRemaining = SPEEDRUN_SECONDS;
    renderTime();

    showModeToast(`Reto ${challengeIndex}/${CHALLENGES_PER_SESSION}: ¡Encuentra ${challenge.target} ${challenge.pool.label} en ${SPEEDRUN_SECONDS} segundos!`);

    timerId = setInterval(speedrunTick, 1000);
  }

  function speedrunTick() {
    timeRemaining -= 1;
    renderTime();
    if (timeRemaining <= 0) {
      clearInterval(timerId);
      startNextInstruction();
    }
  }

  function togglePause() {
    if (!activeChallenge) return;
    isPaused = !isPaused;

    if (isPaused) {
      clearInterval(timerId);
      clearInterval(comboBarInterval);
    } else {
      timerId = setInterval(speedrunTick, 1000);
      if (combo > 1 && comboBarMsLeft > 0) {
        comboBarInterval = setInterval(comboBarTick, COMBO_BAR_TICK_MS);
      }
    }
    updatePauseButtonLabel();
  }

  function updatePauseButtonLabel() {
    const pauseBtn = document.getElementById("speedrun-pause-btn");
    if (pauseBtn) pauseBtn.textContent = isPaused ? "▶ Reanudar" : "⏸ Pausa";
  }

  function resetSpeedrun() {
    startSpeedrun();
  }
  /* ----------------- Modo timer -------------------*/
  function endSpeedrun() {
    clearInterval(timerId);
    clearInterval(comboBarInterval);
    isPaused = false;
    activeChallenge = null;
    hideComboBar();
    clearCellHighlights();
    showModeToast(`Partida terminada. Puntaje final: ${score}`);
    const startSpeedrunBtn = document.getElementById("start-speedrun-btn");
    if (startSpeedrunBtn) startSpeedrunBtn.hidden = false;
  }

    /* End of Modo timer */

  function checkSpeedrunClick(el, cellEl) {
    if (currentMode !== "speedrun" || !activeChallenge || isPaused) return;

    const isCorrect = matchesChallengePool(el, activeChallenge.pool);

    if (isCorrect && activeChallenge.foundIds.has(el.atomicNumber)) {
      return; // ya se contó este elemento en este reto
    }

    markCellResult(cellEl, isCorrect);

    if (isCorrect) {
      activeChallenge.foundIds.add(el.atomicNumber);
      addScore(10);
      activeChallenge.found += 1;

      if (score >= nextComboThreshold) {
        nextComboThreshold += 40;
        activateCombo();
      }

      if (activeChallenge.found >= activeChallenge.target) {
        startNextInstruction();
      }
    }
  }

  function clearCellHighlights() {
    document.querySelectorAll("#periodic-table .element-cell").forEach((cell) => {
      cell.classList.remove("correct", "incorrect");
    });
  }

  function activateCombo() {
    combo = 2;
    renderStatus();
    showComboBar();
  }

  function deactivateCombo() {
    combo = 1;
    renderStatus();
    hideComboBar();
  }

  /* Modo timer */
  function comboBarTick() {
    const fill = document.getElementById("combo-bar-fill");
    comboBarMsLeft -= COMBO_BAR_TICK_MS;
    if (comboBarMsLeft <= 0) {
      clearInterval(comboBarInterval);
      deactivateCombo();
    } else if (fill) {
      fill.style.width = `${(comboBarMsLeft / COMBO_BAR_DURATION_MS) * 100}%`;
    }
  }

  function showComboBar() {
    const container = document.getElementById("combo-bar-container");
    const fill = document.getElementById("combo-bar-fill");
    if (!container || !fill) return;

    clearInterval(comboBarInterval);
    container.hidden = false;
    fill.style.transition = "none";
    comboBarMsLeft = COMBO_BAR_DURATION_MS;
    fill.style.width = "100%";

    comboBarInterval = setInterval(comboBarTick, COMBO_BAR_TICK_MS);
  }

  function hideComboBar() {
    clearInterval(comboBarInterval);
    const container = document.getElementById("combo-bar-container");
    if (container) container.hidden = true;
  }

  function renderTime() {
    const timeEl = document.getElementById("time-value");
    if (timeEl) timeEl.textContent = timeRemaining;
  }
  
  /* Score*/

  function addScore(points) {
    score += points * combo;
    renderStatus();
  }

  function increaseCombo() {
    combo += 1;
    renderStatus();
  }

  function resetCombo() {
    combo = 1;
    renderStatus();
  }

  function renderStatus() {
    const scoreEl = document.getElementById("score-value");
    const comboEl = document.getElementById("combo-value");
    const highScoreEl = document.getElementById("high-score-value");
    if (scoreEl) scoreEl.textContent = score;
    if (comboEl) comboEl.textContent = `x${combo}`;
    if (highScoreEl) highScoreEl.textContent = highScore;

    if (score > highScore) {
      highScore = score;
      localStorage.setItem("tp_high_score", String(highScore));
    }
  }

  function markCellResult(cellEl, isCorrect) {
    if (!cellEl) return;
    cellEl.classList.remove("correct", "incorrect");
    // Forzar reflow para poder re-disparar la animación en clics repetidos.
    void cellEl.offsetWidth;
    cellEl.classList.add(isCorrect ? "correct" : "incorrect");
  }

  function playElementSound(element) {
    // Placeholder: aquí se integrará Web Audio API / Howler.js para
    // reproducir el nombre del elemento o un sonido de "clic".
    console.debug(`(sonido) ${element.symbol} - ${element.name}`);
  }

  /*-----------Modo Alquimia-----------*/

  let alquimiaComposition = {};
  let lastAlquimiaSymbol = null;
  let alquimiaMessageTimer = null;
  let alquimiaHistory = [];

  // Estado del submodo Quiz
  let alquimiaQuizActive = false;
  let alquimiaQuizPaused = false;
  let alquimiaQuizClues = [];
  let alquimiaQuizIndex = 0;
  let alquimiaQuizScore = 0;
  let alquimiaQuizAttemptsLeft = 2;
  let alquimiaQuizProgress = [];
  let alquimiaQuizRunStart = 0;
  let alquimiaQuizLastSymbol = null;
  let alquimiaQuizLastCellEl = null;
  let alquimiaQuizAdvanceTimer = null;

  function compositionsMatch(a, b) {
    const keysA = Object.keys(a);
    const keysB = Object.keys(b);
    if (keysA.length !== keysB.length) return false;
    return keysA.every((key) => a[key] === b[key]);
  }

  function renderAlquimiaTray() {
    const text = document.getElementById("alquimia-selection-text");
    if (!text) return;

    if (alquimiaQuizActive) {
      const clue = alquimiaQuizClues[alquimiaQuizIndex];
      if (!clue) return;
      const progress = alquimiaQuizProgress.length
        ? ` (llevas: ${formatSymbolSequence(alquimiaQuizProgress)})`
        : "";
      text.textContent = `Pista ${alquimiaQuizIndex + 1}/6 — Construye: ${clue.name}${progress}`;
      return;
    }

    const entries = Object.entries(alquimiaComposition);
    text.textContent = entries.length
      ? entries.map(([symbol, count]) => (count > 1 ? `${symbol}${count}` : symbol)).join(" + ")
      : "Haz clic en un elemento; usa el teclado si necesitas más de uno.";
  }

  function showAlquimiaMessage(message, duration = 4000) {
    const text = document.getElementById("alquimia-selection-text");
    if (!text) return;
    clearTimeout(alquimiaMessageTimer);
    text.textContent = message;
    alquimiaMessageTimer = setTimeout(() => {
      renderAlquimiaTray();
    }, duration);
  }

  function startAlquimiaExperimental() {
    alquimiaQuizActive = false;
    clearTimeout(alquimiaQuizAdvanceTimer);
    resetAlquimiaComposition();
    showModeToast("Modo Alquimia (Experimental): combina elementos y presiona \"Crear\" para formar un compuesto.");
  }

  function resetAlquimiaComposition() {
    clearTimeout(alquimiaMessageTimer);
    clearCellHighlights();
    alquimiaComposition = {};
    lastAlquimiaSymbol = null;
    alquimiaHistory = [];
    renderAlquimiaTray();
  }

  function checkAlquimiaClick(el, cellEl) {
    if (currentMode !== "alquimia") return;

    if (alquimiaQuizActive) {
      checkAlquimiaQuizClick(el, cellEl);
      return;
    }

    pushAlquimiaHistory();
    lastAlquimiaSymbol = el.symbol;
    alquimiaComposition[el.symbol] = (alquimiaComposition[el.symbol] || 0) + 1;
    renderAlquimiaTray();
  }

  function setAlquimiaCount(digit) {
    if (currentMode !== "alquimia") return;

    if (alquimiaQuizActive) {
      setAlquimiaQuizCount(digit);
      return;
    }

    if (!lastAlquimiaSymbol) return;
    pushAlquimiaHistory();
    if (digit === 0) {
      delete alquimiaComposition[lastAlquimiaSymbol];
    } else {
      alquimiaComposition[lastAlquimiaSymbol] = digit;
    }
    renderAlquimiaTray();
  }

  function pushAlquimiaHistory() {
    alquimiaHistory.push({
      composition: { ...alquimiaComposition },
      lastSymbol: lastAlquimiaSymbol
    });
    if (alquimiaHistory.length > 20) alquimiaHistory.shift();
  }

  function undoAlquimiaStep() {
    if (currentMode !== "alquimia" || alquimiaQuizActive) return;
    const previous = alquimiaHistory.pop();
    if (!previous) return;
    alquimiaComposition = previous.composition;
    lastAlquimiaSymbol = previous.lastSymbol;
    renderAlquimiaTray();
  }

  function craftAlquimiaCompound() {
    if (alquimiaQuizActive) return;
    if (Object.keys(alquimiaComposition).length === 0) return;

    const match = compounds.find((compound) => compositionsMatch(alquimiaComposition, compound.composition));

    alquimiaComposition = {};
    lastAlquimiaSymbol = null;
    alquimiaHistory = [];

    if (match) {
      showAlquimiaMessage(`¡Creaste ${match.name} (${match.display})! ${match.fact}`, 6000);
    } else {
      showAlquimiaMessage("Esa combinación no forma un compuesto conocido. Intenta de nuevo.");
    }
  }

    /* ---- Quiz de Alquimia ---- */

  function shuffledCompounds() {
    const pool = compounds.slice();
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return pool;
  }

  function expectedOrderFor(compound) {
    return Object.entries(compound.composition).flatMap(([symbol, count]) => Array(count).fill(symbol));
  }

  function formatSymbolSequence(sequence) {
    const groups = [];
    sequence.forEach((symbol) => {
      const last = groups[groups.length - 1];
      if (last && last.symbol === symbol) {
        last.count += 1;
      } else {
        groups.push({ symbol, count: 1 });
      }
    });
    return groups.map((g) => (g.count > 1 ? `${g.symbol}${g.count}` : g.symbol)).join(" + ");
  }

  function beginAlquimiaQuiz() {
    clearTimeout(alquimiaMessageTimer);
    clearTimeout(alquimiaQuizAdvanceTimer);

    alquimiaQuizActive = true;
    alquimiaQuizPaused = false;
    alquimiaQuizClues = shuffledCompounds().slice(0, 6);
    alquimiaQuizIndex = 0;
    alquimiaQuizScore = 0;

    showAlquimiaQuizClue();
  }

  function startAlquimiaQuiz() {
    if (currentMode !== "alquimia" || alquimiaQuizActive) return;
    beginAlquimiaQuiz();
  }

  function showAlquimiaQuizClue() {
    clearTimeout(alquimiaMessageTimer);
    clearCellHighlights();
    alquimiaComposition = {};
    lastAlquimiaSymbol = null;
    alquimiaQuizProgress = [];
    alquimiaQuizRunStart = 0;
    alquimiaQuizLastSymbol = null;
    alquimiaQuizLastCellEl = null;
    alquimiaQuizAttemptsLeft = 2;
    renderAlquimiaTray();
  }

  function tryAlquimiaQuizCandidate(candidate, clue) {
    const expectedOrder = expectedOrderFor(clue);
    const isCorrect =
      candidate.length <= expectedOrder.length &&
      expectedOrder.slice(0, candidate.length).every((symbol, i) => symbol === candidate[i]);

    if (!isCorrect) return false;

    alquimiaQuizProgress = candidate;

    if (alquimiaQuizProgress.length === expectedOrder.length) {
      alquimiaQuizScore += 1;
      showAlquimiaMessage(`¡Correcto! ${clue.name} (${clue.display}).`, 1400);
      alquimiaQuizAdvanceTimer = setTimeout(advanceAlquimiaQuiz, 1400);
    } else {
      renderAlquimiaTray();
    }
    return true;
  }

  function failAlquimiaQuizAttempt(clue) {
    alquimiaQuizAttemptsLeft -= 1;
    if (alquimiaQuizAttemptsLeft > 0) {
      alquimiaQuizProgress = [];
      alquimiaQuizRunStart = 0;
      alquimiaQuizLastSymbol = null;
      showAlquimiaMessage("Ese no va ahí. Te queda 1 intento para esta pista.", 1600);
      alquimiaQuizAdvanceTimer = setTimeout(clearCellHighlights, 1600);
    } else {
      showAlquimiaMessage(`Era ${clue.name} (${clue.display}). ¡Sigamos!`, 1800);
      alquimiaQuizAdvanceTimer = setTimeout(advanceAlquimiaQuiz, 1800);
    }
  }

  function checkAlquimiaQuizClick(el, cellEl) {
    if (!alquimiaQuizActive || alquimiaQuizPaused) return;

    const clue = alquimiaQuizClues[alquimiaQuizIndex];
    if (!clue) return;

    alquimiaQuizLastCellEl = cellEl;

    if (el.symbol !== alquimiaQuizLastSymbol) {
      alquimiaQuizRunStart = alquimiaQuizProgress.length;
      alquimiaQuizLastSymbol = el.symbol;
    }

    const runLength = alquimiaQuizProgress.length - alquimiaQuizRunStart;
    const candidate = alquimiaQuizProgress
      .slice(0, alquimiaQuizRunStart)
      .concat(Array(runLength + 1).fill(el.symbol));

    const isCorrect = tryAlquimiaQuizCandidate(candidate, clue);
    markCellResult(cellEl, isCorrect);

    if (!isCorrect) {
      failAlquimiaQuizAttempt(clue);
    }
  }

  function setAlquimiaQuizCount(digit) {
    if (!alquimiaQuizActive || alquimiaQuizPaused || !alquimiaQuizLastSymbol || digit < 1) return;

    const clue = alquimiaQuizClues[alquimiaQuizIndex];
    if (!clue) return;

    const candidate = alquimiaQuizProgress
      .slice(0, alquimiaQuizRunStart)
      .concat(Array(digit).fill(alquimiaQuizLastSymbol));

    const isCorrect = tryAlquimiaQuizCandidate(candidate, clue);
    markCellResult(alquimiaQuizLastCellEl, isCorrect);

    if (!isCorrect) {
      failAlquimiaQuizAttempt(clue);
    }
  }

  function advanceAlquimiaQuiz() {
    alquimiaQuizIndex += 1;
    if (alquimiaQuizIndex >= alquimiaQuizClues.length) {
      const finalScore = alquimiaQuizScore;
      alquimiaQuizActive = false;
      showAlquimiaMessage(`¡Quiz terminado! Acertaste ${finalScore}/6.`, 6000);
      return;
    }
    showAlquimiaQuizClue();
  }

  function toggleAlquimiaQuizPause() {
    if (!alquimiaQuizActive) return;
    alquimiaQuizPaused = !alquimiaQuizPaused;
    showAlquimiaMessage(alquimiaQuizPaused ? "Quiz en pausa." : "Quiz reanudado.", 1500);
  }

  function resetAlquimiaQuiz() {
    if (!alquimiaQuizActive) return;
    beginAlquimiaQuiz();
  }

  function endAlquimiaQuiz() {
    if (!alquimiaQuizActive) return;
    clearTimeout(alquimiaQuizAdvanceTimer);
    alquimiaQuizActive = false;
    resetAlquimiaComposition();
  }

  /* ------------ Final Modo Alquimia ----------- */

    /*-----------Modo Trivia (con IA)-----------*/

  const TRIVIA_ROUNDS = 6;
  const TRIVIA_ATTEMPTS = 3;
  const TRIVIA_MAX_HINTS = 3;

  let triviaActive = false;
  let triviaPaused = false;
  let triviaTargetAtomicNumber = null;
  let triviaClues = [];
  let triviaIndex = 0;
  let triviaAttemptsLeft = TRIVIA_ATTEMPTS;
  let triviaHintsUsed = 0;
  let triviaHintIndicesUsed = [];
  let triviaTimerId = null;
  let triviaElapsedSeconds = 0;
  let triviaCorrectCount = 0;
  let triviaAdvanceTimer = null;
  let triviaMessageTimer = null;

  function pickTriviaClues() {
    const pool = ((typeof elements !== "undefined" && elements) || window.elements || []).slice();
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return pool.slice(0, TRIVIA_ROUNDS);
  }

  function buildTriviaRiddleText(el) {
    const config = el.electronConfig.join(", ");
    return `Tengo número atómico ${el.atomicNumber}, mi configuración electrónica es ${config}. Aquí va una pista: ${el.funFact} ¿Qué elemento soy?`;
  }

  const TRIVIA_HINT_GENERATORS = [
    (el) => `Pertenezco a la familia de los ${el.category}.`,
    (el) => `Mi masa atómica es ${el.atomicMass}.`,
    (el) => `A 25°C me encuentro en estado ${el.state}.`,
    (el) => (el.density != null ? `Mi densidad es ${el.density} g/cm³.` : null),
    (el) => (el.electronegativity != null ? `Mi electronegatividad es ${el.electronegativity}.` : null),
    (el) => `Fui descubierto por ${el.discoverer} en ${el.discoveryYear}.`,
    (el) => `Uso cotidiano: ${el.everydayUse}`,
    (el) => (el.radioactive ? "Soy radiactivo." : "No soy radiactivo."),
    (el) => (el.heavyMetal ? "Se me considera un metal pesado." : "No se me considera un metal pesado.")
  ];

  function pickTriviaHintText(el) {
    const available = TRIVIA_HINT_GENERATORS
      .map((generate, idx) => ({ idx, text: generate(el) }))
      .filter((entry) => entry.text && !triviaHintIndicesUsed.includes(entry.idx));

    if (available.length === 0) return null;

    const choice = available[Math.floor(Math.random() * available.length)];
    triviaHintIndicesUsed.push(choice.idx);
    return choice.text;
  }

  function formatElapsedTime(totalSeconds) {
    const m = Math.floor(totalSeconds / 60);
    const s = totalSeconds % 60;
    return `${m}:${String(s).padStart(2, "0")}`;
  }

  function renderTriviaTime() {
    const timeEl = document.getElementById("trivia-time-value");
    if (timeEl) timeEl.textContent = formatElapsedTime(triviaElapsedSeconds);
  }

  function renderTriviaHintButton() {
    const hintBtn = document.getElementById("trivia-hint-btn");
    if (hintBtn) hintBtn.textContent = `💡 Pista (${TRIVIA_MAX_HINTS - triviaHintsUsed})`;
  }

  function setTriviaAiButtonVisible(visible) {
    const aiBtn = document.getElementById("ai-challenge-btn");
    if (aiBtn) aiBtn.hidden = !visible;
  }

  function showTriviaMessage(message, duration = 0) {
    const text = document.getElementById("trivia-riddle-text");
    if (!text) return;
    clearTimeout(triviaMessageTimer);
    text.textContent = message;
    if (duration > 0) {
      triviaMessageTimer = setTimeout(() => {
        renderCurrentTriviaRiddle();
      }, duration);
    }
  }

  function renderCurrentTriviaRiddle() {
    const el = triviaClues[triviaIndex];
    if (!el) return;
    showTriviaMessage(`Acertijo ${triviaIndex + 1}/${TRIVIA_ROUNDS}: ${buildTriviaRiddleText(el)}`);
  }

  function triviaTick() {
    triviaElapsedSeconds += 1;
    renderTriviaTime();
  }

  function showTriviaRound() {
    clearCellHighlights();
    triviaAttemptsLeft = TRIVIA_ATTEMPTS;
    triviaHintIndicesUsed = [];
    const el = triviaClues[triviaIndex];
    triviaTargetAtomicNumber = el.atomicNumber;
    renderCurrentTriviaRiddle();
  }

  function beginTriviaGame() {
    clearInterval(triviaTimerId);
    clearTimeout(triviaAdvanceTimer);
    clearTimeout(triviaMessageTimer);

    triviaActive = true;
    triviaPaused = false;
    triviaClues = pickTriviaClues();
    triviaIndex = 0;
    triviaHintsUsed = 0;
    triviaElapsedSeconds = 0;
    triviaCorrectCount = 0;
    renderTriviaTime();
    renderTriviaHintButton();
    setTriviaAiButtonVisible(false);
    triviaTimerId = setInterval(triviaTick, 1000);

    showTriviaRound();
  }

  function startTriviaGame() {
    if (currentMode !== "trivia" || triviaActive) return;
    beginTriviaGame();
  }

  function advanceTriviaTimer() {
    clearTimeout(triviaAdvanceTimer);
    triviaAdvanceTimer = setTimeout(advanceTriviaRound, 1600);
  }

  function advanceTriviaRound() {
    triviaIndex += 1;
    triviaTargetAtomicNumber = null;
    if (triviaIndex >= triviaClues.length) {
      finishTriviaGame();
      return;
    }
    showTriviaRound();
  }

  function finishTriviaGame() {
    clearInterval(triviaTimerId);
    triviaActive = false;
    triviaPaused = false;
    triviaTargetAtomicNumber = null;
    clearCellHighlights();
    showTriviaMessage(`¡Partida terminada! Acertaste ${triviaCorrectCount}/${TRIVIA_ROUNDS} acertijos en ${formatElapsedTime(triviaElapsedSeconds)}.`);
    setTriviaAiButtonVisible(true);
  }

  function checkTriviaClick(el, cellEl) {
    if (currentMode !== "trivia" || !triviaActive || triviaPaused || triviaTargetAtomicNumber === null) return;

    const isCorrect = el.atomicNumber === triviaTargetAtomicNumber;
    markCellResult(cellEl, isCorrect);

    if (isCorrect) {
      triviaCorrectCount += 1;
      showTriviaMessage(`¡Correcto! Era ${el.name} (${el.symbol}).`, 1500);
      advanceTriviaTimer();
      return;
    }

    triviaAttemptsLeft -= 1;
    if (triviaAttemptsLeft > 0) {
      showTriviaMessage(`No es esa. Te quedan ${triviaAttemptsLeft} intentos.`, 1400);
    } else {
      const target = triviaClues[triviaIndex];
      showTriviaMessage(`Era ${target.name} (${target.symbol}). ¡Vamos con el siguiente!`, 1800);
      advanceTriviaTimer();
    }
  }

  function useTriviaHint() {
    if (currentMode !== "trivia" || !triviaActive || triviaPaused || triviaTargetAtomicNumber === null) return;
    if (triviaHintsUsed >= TRIVIA_MAX_HINTS) {
      showTriviaMessage(`Ya usaste tus ${TRIVIA_MAX_HINTS} pistas extra de esta partida.`, 2000);
      return;
    }
    const el = triviaClues[triviaIndex];
    const hintText = pickTriviaHintText(el);
    if (!hintText) {
      showTriviaMessage("No quedan más pistas disponibles para este elemento.", 2000);
      return;
    }
    triviaHintsUsed += 1;
    renderTriviaHintButton();
    showTriviaMessage(`${hintText} (Pista ${triviaHintsUsed}/${TRIVIA_MAX_HINTS})`, 2500);
  }

  function toggleTriviaPause() {
    if (!triviaActive) return;
    triviaPaused = !triviaPaused;
    if (triviaPaused) {
      clearInterval(triviaTimerId);
      showTriviaMessage("⏸ Trivia en pausa.");
    } else {
      triviaTimerId = setInterval(triviaTick, 1000);
      renderCurrentTriviaRiddle();
    }
  }

  function resetTriviaGame() {
    if (!triviaActive) return;
    beginTriviaGame();
  }

  function endTriviaGame() {
    if (!triviaActive) return;
    clearInterval(triviaTimerId);
    clearTimeout(triviaAdvanceTimer);
    clearTimeout(triviaMessageTimer);
    triviaActive = false;
    triviaPaused = false;
    triviaTargetAtomicNumber = null;
    clearCellHighlights();
    triviaElapsedSeconds = 0;
    renderTriviaTime();
    renderTriviaHintButton();
    setTriviaAiButtonVisible(true);
    showTriviaMessage("Presiona \"Generar Reto\" para comenzar una partida de 6 acertijos.");
  }
/*  --------- Final Modo Trivia ----------- */

/*-----------Modo Ahorcado-----------*/

  const HANGMAN_MAX_ERRORS = 6;
  const HANGMAN_TOTAL_ROUNDS = 4;
  const HANGMAN_PARTS = [
    "hangman-ingredient-1",
    "hangman-ingredient-2",
    "hangman-ingredient-3",
    "hangman-ingredient-4",
    "hangman-smoke",
    "hangman-explosion"
  ];

  const HANGMAN_CATEGORIES = [
    { key: "alcalinos", match: "Alcalinos", cssVar: "cat-alcalinos" },
    { key: "alcalinotereos", match: "Alcalinotérreos", cssVar: "cat-alcalinotereos" },
    { key: "transicion", match: "Metales de transición", cssVar: "cat-transicion" },
    { key: "post-transicion", match: "Metales post-transición", cssVar: "cat-post-transicion" },
    { key: "metaloides", match: "Metaloides", cssVar: "cat-metaloides" },
    { key: "no-metales", match: "No metales", cssVar: "cat-no-metales" },
    { key: "halogenos", match: "Halógenos", cssVar: "cat-halogenos" },
    { key: "gases-nobles", match: "Gases nobles", cssVar: "cat-gases-nobles" },
    { key: "lantanidos", match: "Lantánidos", cssVar: "cat-lantanidos" },
    { key: "actinidos", match: "Actínidos", cssVar: "cat-actinidos" }
  ];

  let hangmanActive = false;
  let hangmanRunStarted = false;
  let hangmanCategoryKey = null;
  let hangmanRoundIndex = 0;
  let hangmanTotalScore = 0;
  let hangmanRoundResults = [];
  let hangmanUsedWords = [];
  let hangmanCurrentElement = null;
  let hangmanDisplayName = "";
  let hangmanNormalizedName = "";
  let hangmanGuessedLetters = new Set();
  let hangmanWrongCount = 0;
  let hangmanRoundAdvanceTimer = null;

  function normalizeHangmanText(str) {
    return str
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toUpperCase();
  }

  function getHangmanWordPool() {
    const pool = (typeof elements !== "undefined" && elements) || window.elements || [];
    if (!hangmanCategoryKey) return pool;
    const categoryDef = HANGMAN_CATEGORIES.find((c) => c.key === hangmanCategoryKey);
    return categoryDef ? pool.filter((el) => el.category === categoryDef.match) : pool;
  }

  function pickHangmanElement() {
    const fullPool = getHangmanWordPool();
    const unused = fullPool.filter((el) => !hangmanUsedWords.includes(el.atomicNumber));
    const source = unused.length ? unused : fullPool;
    return source[Math.floor(Math.random() * source.length)];
  }

  function getHangmanCategoryVar(el) {
    const categoryDef = HANGMAN_CATEGORIES.find((c) => c.match === el.category);
    return categoryDef ? categoryDef.cssVar : "cat-desconocido";
  }

  function renderHangmanFigure() {
    HANGMAN_PARTS.forEach((id, index) => {
      const part = document.getElementById(id);
      if (part) part.classList.toggle("visible", index < hangmanWrongCount);
    });
  }

  function renderHangmanTopInfo() {
    const el = document.getElementById("hangman-round-indicator");
    if (!el) return;
    if (hangmanRunStarted) {
      const roundNum = Math.min(hangmanRoundIndex + 1, HANGMAN_TOTAL_ROUNDS);
      el.textContent = `Ronda ${roundNum}/${HANGMAN_TOTAL_ROUNDS} · Puntaje: ${hangmanTotalScore}`;
    } else {
      el.textContent = "";
    }
  }

  function renderHangmanElementCard() {
    const card = document.getElementById("hangman-element-card");
    const symbolEl = document.getElementById("hangman-card-symbol");
    if (!card || !symbolEl || !hangmanCurrentElement) return;
    card.style.background = `var(--${getHangmanCategoryVar(hangmanCurrentElement)})`;
    symbolEl.textContent = hangmanCurrentElement.symbol;
    card.hidden = false;
  }

  function renderHangmanWord() {
    const el = document.getElementById("hangman-word-display");
    if (!el || !hangmanNormalizedName) return;
    el.textContent = hangmanNormalizedName
      .split("")
      .map((letter, i) => (hangmanGuessedLetters.has(letter) ? hangmanDisplayName[i] : "_"))
      .join(" ");
  }

  function setHangmanStatusText(message) {
    const el = document.getElementById("hangman-status-text");
    if (el) el.textContent = message;
  }

  function setHangmanKeyboardEnabled(enabled) {
    document.querySelectorAll("#hangman-keyboard .hangman-key").forEach((btn) => {
      btn.disabled = enabled ? btn.classList.contains("used") : true;
    });
  }

  function resetHangmanKeyboard() {
    document.querySelectorAll("#hangman-keyboard .hangman-key").forEach((btn) => {
      btn.disabled = false;
      btn.classList.remove("used", "correct", "incorrect");
    });
  }

  function setHangmanCategoryButtonsEnabled(enabled) {
    document.querySelectorAll("#hangman-category-picker .hangman-category-btn").forEach((btn) => {
      btn.disabled = !enabled;
    });
  }

  function setHangmanActiveCategoryButton(categoryKey) {
    document.querySelectorAll("#hangman-category-picker .hangman-category-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.category === categoryKey);
    });
  }

  function setHangmanContentView(view) {
    const idleEl = document.getElementById("hangman-idle-text");
    const board = document.getElementById("hangman-board");
    const summary = document.getElementById("hangman-summary");
    if (idleEl) idleEl.hidden = view !== "idle";
    if (board) board.hidden = view !== "board";
    if (summary) summary.hidden = view !== "summary";
  }

  function showHangmanIdle() {
    clearTimeout(hangmanRoundAdvanceTimer);
    hangmanActive = false;
    hangmanRunStarted = false;
    hangmanCategoryKey = null;
    setHangmanCategoryButtonsEnabled(true);
    setHangmanActiveCategoryButton(null);
    setHangmanContentView("idle");
    renderHangmanTopInfo();
  }

  function beginHangmanRound() {
    hangmanCurrentElement = pickHangmanElement();
    hangmanUsedWords.push(hangmanCurrentElement.atomicNumber);
    hangmanDisplayName = hangmanCurrentElement.name;
    hangmanNormalizedName = normalizeHangmanText(hangmanDisplayName);
    hangmanGuessedLetters = new Set();
    hangmanWrongCount = 0;
    hangmanActive = true;

    resetHangmanKeyboard();
    setHangmanKeyboardEnabled(true);
    renderHangmanFigure();
    renderHangmanTopInfo();
    renderHangmanWord();
    setHangmanStatusText("Mezcla las sustancias correctas antes de que explote.");

    const cardEl = document.getElementById("hangman-element-card");
    if (cardEl) cardEl.hidden = true;

    setHangmanContentView("board");
  }

  function startHangmanRun(categoryKey) {
    if (currentMode !== "ahorcado") return;
    clearTimeout(hangmanRoundAdvanceTimer);
    hangmanCategoryKey = categoryKey;
    hangmanRunStarted = true;
    hangmanRoundIndex = 0;
    hangmanTotalScore = 0;
    hangmanRoundResults = [];
    hangmanUsedWords = [];
    setHangmanCategoryButtonsEnabled(false);
    setHangmanActiveCategoryButton(categoryKey);
    beginHangmanRound();
  }

  function recordHangmanRoundResult(won) {
    const points = won ? 10 + (HANGMAN_MAX_ERRORS - hangmanWrongCount) * 15 : 0;
    hangmanTotalScore += points;
    hangmanRoundResults.push({ won, points });
    renderHangmanTopInfo();
  }

  function advanceHangmanRound() {
    hangmanRoundIndex += 1;
    if (hangmanRoundIndex >= HANGMAN_TOTAL_ROUNDS) {
      showHangmanSummary();
      return;
    }
    beginHangmanRound();
  }

  function showHangmanSummary() {
    hangmanActive = false;
    setHangmanCategoryButtonsEnabled(true);
    setHangmanContentView("summary");
    renderHangmanTopInfo();

    const resultsEl = document.getElementById("hangman-summary-results");
    if (resultsEl) {
      resultsEl.innerHTML = "";
      hangmanRoundResults.forEach((result, index) => {
        const badge = document.createElement("div");
        badge.className = "hangman-summary-badge " + (result.won ? "won" : "lost");
        badge.textContent = result.won ? "✔" : "✖";
        badge.title = `Ronda ${index + 1}`;
        resultsEl.appendChild(badge);
      });
    }
  }

  function guessHangmanLetter(letter, btnEl) {
    if (currentMode !== "ahorcado" || !hangmanActive) return;
    if (hangmanGuessedLetters.has(letter)) return;

    hangmanGuessedLetters.add(letter);

    const isCorrect = hangmanNormalizedName.includes(letter);
    if (btnEl) {
      btnEl.disabled = true;
      btnEl.classList.add("used", isCorrect ? "correct" : "incorrect");
    }

    if (isCorrect) {
      renderHangmanWord();
      const solved = hangmanNormalizedName
        .split("")
        .every((l) => hangmanGuessedLetters.has(l));
      if (solved) {
        hangmanActive = false;
        setHangmanKeyboardEnabled(false);
        setHangmanStatusText(`¡Lo lograste! Era ${hangmanDisplayName}.`);
        renderHangmanElementCard();
        recordHangmanRoundResult(true);
        hangmanRoundAdvanceTimer = setTimeout(advanceHangmanRound, 1600);
      }
      return;
    }

    hangmanWrongCount += 1;
    renderHangmanFigure();

    if (hangmanWrongCount >= HANGMAN_MAX_ERRORS) {
      hangmanActive = false;
      setHangmanKeyboardEnabled(false);
      const wordDisplayEl = document.getElementById("hangman-word-display");
      if (wordDisplayEl) wordDisplayEl.textContent = hangmanNormalizedName.split("").join(" ");
      setHangmanStatusText(`¡Boom! La mezcla explotó. Era ${hangmanDisplayName}.`);
      renderHangmanElementCard();
      recordHangmanRoundResult(false);
      hangmanRoundAdvanceTimer = setTimeout(advanceHangmanRound, 1800);
    }
  }

  function resetHangmanGame() {
    if (currentMode !== "ahorcado" || !hangmanRunStarted) return;
    startHangmanRun(hangmanCategoryKey);
  }

  function endHangmanGame() {
    showHangmanIdle();
  }

  /*  --------- Final Modo Ahorcado ----------- */


  /*-----------Modo Chistes-----------*/

  const JOKES_FEEDBACK = {
    good: ["¡Sabía que te iba a sacar una sonrisa! 😄", "Los químicos de verdad se ríen con estos.", "¡Buen gusto para el humor científico!"],
    bad: ["Ouch, hasta al mortero le dio pena. 🙈", "Tienes razón, este estuvo flojo.", "A veces ni la ciencia puede salvar un chiste."]
  };

  let jokesUsedIndexes = [];
  let jokesCurrentJoke = null;
  let jokesRevealed = false;
  let jokesCount = 0;

  function getJokesPool() {
    return (typeof CHISTES_QUIMICA !== "undefined" && CHISTES_QUIMICA) || window.CHISTES_QUIMICA || [];
  }

  function pickRandomJoke() {
    const pool = getJokesPool();
    if (!pool.length) return { setup: "Todavía no hay chistes cargados.", punchline: "" };
    const unused = pool.map((_, i) => i).filter((i) => !jokesUsedIndexes.includes(i));
    if (!unused.length) jokesUsedIndexes = [];
    const indexPool = unused.length ? unused : pool.map((_, i) => i);
    const idx = indexPool[Math.floor(Math.random() * indexPool.length)];
    jokesUsedIndexes.push(idx);
    return pool[idx];
  }

  function renderJokesCard() {
    const setupEl = document.getElementById("jokes-setup");
    const punchlineEl = document.getElementById("jokes-punchline");
    const cardEl = document.getElementById("jokes-card");
    const counterEl = document.getElementById("jokes-counter");
    const revealBtn = document.getElementById("jokes-reveal-btn");
    const nextBtn = document.getElementById("jokes-next-btn");
    const reactionsEl = document.getElementById("jokes-reactions");
    const feedbackEl = document.getElementById("jokes-reaction-feedback");

    if (setupEl) setupEl.textContent = jokesCurrentJoke ? jokesCurrentJoke.setup : "";
    if (punchlineEl) punchlineEl.textContent = jokesCurrentJoke ? jokesCurrentJoke.punchline : "";
    if (counterEl) counterEl.textContent = `Chiste ${jokesCount}`;
    if (cardEl) cardEl.classList.toggle("flipped", jokesRevealed);
    if (revealBtn) revealBtn.hidden = jokesRevealed;
    if (nextBtn) nextBtn.hidden = !jokesRevealed;
    if (reactionsEl) reactionsEl.hidden = !jokesRevealed;
    if (feedbackEl) feedbackEl.textContent = "";
  }

  function showNextJoke() {
    jokesCurrentJoke = pickRandomJoke();
    jokesRevealed = false;
    jokesCount += 1;
    renderJokesCard();
  }

  function revealJokePunchline() {
    if (!jokesCurrentJoke) return;
    jokesRevealed = true;
    renderJokesCard();
  }

  function reactToJoke(reaction) {
    const feedbackEl = document.getElementById("jokes-reaction-feedback");
    if (!feedbackEl) return;
    const options = JOKES_FEEDBACK[reaction] || [];
    if (!options.length) return;
    feedbackEl.textContent = options[Math.floor(Math.random() * options.length)];
  }

  function resetJokesMode() {
    jokesUsedIndexes = [];
    jokesCount = 0;
    jokesCurrentJoke = null;
    jokesRevealed = false;
    showNextJoke();

    const listEl = document.getElementById("jokes-list");
    const toggleBtn = document.getElementById("jokes-list-toggle");
    if (listEl) listEl.hidden = true;
    if (toggleBtn) {
      toggleBtn.classList.remove("expanded");
      toggleBtn.setAttribute("aria-expanded", "false");
    }
  }

  function toggleJokesList() {
    const listEl = document.getElementById("jokes-list");
    const toggleBtn = document.getElementById("jokes-list-toggle");
    if (!listEl || !toggleBtn) return;

    const expanding = listEl.hidden;
    listEl.hidden = !expanding;
    toggleBtn.classList.toggle("expanded", expanding);
    toggleBtn.setAttribute("aria-expanded", String(expanding));

    if (expanding && !listEl.dataset.built) {
      listEl.dataset.built = "true";
      getJokesPool().forEach((joke) => {
        const item = document.createElement("div");
        item.className = "jokes-list-item";

        const setupEl = document.createElement("p");
        setupEl.className = "jokes-list-setup";
        setupEl.textContent = joke.setup;

        const punchlineEl = document.createElement("p");
        punchlineEl.className = "jokes-list-punchline";
        punchlineEl.textContent = joke.punchline;

        item.appendChild(setupEl);
        item.appendChild(punchlineEl);
        listEl.appendChild(item);
      });
    }
  }

/* --------- Fin Modo Chistes ----------- */

/*-----------Modo Historia-----------*/

let historiaCurrentFilter = "todos";
let historiaSelectedOrder = null;

function getHistoriaEventos() {
  return (typeof HISTORIA_EVENTOS !== "undefined" && HISTORIA_EVENTOS) || window.HISTORIA_EVENTOS || [];
}

function renderHistoriaTimeline() {
  const track = document.getElementById("historia-timeline");
  if (!track) return;
  track.innerHTML = "";

  getHistoriaEventos().forEach((evento) => {
    const node = document.createElement("button");
    node.type = "button";
    node.className = "historia-node";
    node.dataset.order = evento.order;
    node.dataset.type = evento.type;
    if (historiaCurrentFilter !== "todos" && evento.type !== historiaCurrentFilter) {
      node.classList.add("hidden-by-filter");
    }
    if (evento.order === historiaSelectedOrder) {
      node.classList.add("active");
    }

    const dot = document.createElement("span");
    dot.className = "historia-dot";
    dot.textContent = evento.icon;

    const year = document.createElement("span");
    year.className = "historia-year";
    year.textContent = evento.year;

    node.appendChild(dot);
    node.appendChild(year);

    node.addEventListener("click", () => selectHistoriaEvent(evento.order));

    track.appendChild(node);
  });
}

function renderHistoriaDetail() {
  const detailEl = document.getElementById("historia-detail");
  if (!detailEl) return;

  const evento = getHistoriaEventos().find((e) => e.order === historiaSelectedOrder);
  if (!evento) {
    detailEl.hidden = true;
    detailEl.innerHTML = '<p class="historia-detail-placeholder">👆 Toca un punto de la línea del tiempo para descubrir qué pasó.</p>';
    return;
  }

  const badgeLabels = { elemento: "Elemento", cientifico: "Científico", tabla: "Tabla periódica" };
  const badgeLabel = badgeLabels[evento.type] || evento.type;

  detailEl.hidden = false;
  detailEl.innerHTML = `
    <div class="historia-detail-top">
      <span class="historia-detail-icon">${evento.icon}</span>
      <div>
        <p class="historia-detail-year">${evento.year}</p>
        <h3 class="historia-detail-title">${evento.title}</h3>
      </div>
    </div>
    <span class="historia-detail-badge badge-${evento.type}">${badgeLabel}</span>
    <p class="historia-detail-description">${evento.description}</p>
  `;
}

function selectHistoriaEvent(order) {
  historiaSelectedOrder = order;
  document.querySelectorAll(".historia-node").forEach((node) => {
    node.classList.toggle("active", Number(node.dataset.order) === order);
  });
  renderHistoriaDetail();
}

function filterHistoriaEvents(filter) {
  historiaCurrentFilter = filter;
  document.querySelectorAll(".historia-filter-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.filter === filter);
  });
  renderHistoriaTimeline();
}

function resetHistoriaMode() {
  historiaCurrentFilter = "todos";
  historiaSelectedOrder = null;
  document.querySelectorAll(".historia-filter-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.filter === "todos");
  });
  renderHistoriaTimeline();
  renderHistoriaDetail();

  const scrollEl = document.querySelector(".historia-timeline-scroll");
  if (scrollEl) scrollEl.scrollLeft = 0;
}

/* --------- Fin Modo Historia ----------- */


/* Return the public API of the GameEngine module */
  return {
    setMode,
    addScore,
    increaseCombo,
    resetCombo,
    markCellResult,
    playElementSound,
    startSpeedrun,
    checkSpeedrunClick,
    togglePause,
    resetSpeedrun,
    endSpeedrun,
    checkAlquimiaClick,
    setAlquimiaCount,
    craftAlquimiaCompound,
    startAlquimiaQuiz,
    toggleAlquimiaQuizPause,
    resetAlquimiaQuiz,
    endAlquimiaQuiz,
    undoAlquimiaStep,
    startTriviaGame,
    checkTriviaClick,
    useTriviaHint,
    toggleTriviaPause,
    resetTriviaGame,
    endTriviaGame,
    startHangmanRun,
    guessHangmanLetter,
    resetHangmanGame,
    endHangmanGame,
    showNextJoke,
    revealJokePunchline,
    reactToJoke,
    toggleJokesList,
    resetJokesMode,
    filterHistoriaEvents,
    resetHistoriaMode,

    get state() {
      return { currentMode, score, combo, highScore, timeRemaining };
    }
  };
})();

window.GameEngine = GameEngine;

