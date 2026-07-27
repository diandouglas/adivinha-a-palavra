const WORD_LENGTH = 5;
const MAX_GUESSES = 6;
const STORAGE_KEY = "adivinha-stats";
const KEY_ROWS = [
  ["Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P"],
  ["A", "S", "D", "F", "G", "H", "J", "K", "L"],
  ["ENTER", "Z", "X", "C", "V", "B", "N", "M", "BACK"],
];

let answer = "";
let guesses = [];
let currentGuess = "";
let gameOver = false;

const boardEl = document.getElementById("board");
const keyboardEl = document.getElementById("keyboard");
const messageEl = document.getElementById("message");
const statsModal = document.getElementById("stats-modal");
const playAgainBtn = document.getElementById("play-again-btn");

function pickWord() {
  return WORDS[Math.floor(Math.random() * WORDS.length)];
}

function buildBoard() {
  boardEl.innerHTML = "";
  for (let r = 0; r < MAX_GUESSES; r++) {
    const row = document.createElement("div");
    row.classList.add("row");
    row.id = `row-${r}`;
    for (let c = 0; c < WORD_LENGTH; c++) {
      const tile = document.createElement("div");
      tile.classList.add("tile");
      tile.id = `tile-${r}-${c}`;
      row.appendChild(tile);
    }
    boardEl.appendChild(row);
  }
}

function buildKeyboard() {
  keyboardEl.innerHTML = "";
  KEY_ROWS.forEach((row) => {
    const rowEl = document.createElement("div");
    rowEl.classList.add("key-row");
    row.forEach((key) => {
      const btn = document.createElement("button");
      btn.classList.add("key");
      btn.dataset.key = key;
      if (key === "ENTER" || key === "BACK") btn.classList.add("wide");
      btn.textContent = key === "BACK" ? "⌫" : key === "ENTER" ? "OK" : key;
      btn.addEventListener("click", () => handleKey(key));
      rowEl.appendChild(btn);
    });
    keyboardEl.appendChild(rowEl);
  });
}

function showMessage(text, duration = 1500) {
  messageEl.textContent = text;
  if (duration > 0) {
    setTimeout(() => {
      if (messageEl.textContent === text) messageEl.textContent = "";
    }, duration);
  }
}

function handleKey(key) {
  if (gameOver) return;
  if (key === "ENTER") {
    submitGuess();
  } else if (key === "BACK") {
    currentGuess = currentGuess.slice(0, -1);
    renderCurrentRow();
  } else if (/^[A-Z]$/.test(key) && currentGuess.length < WORD_LENGTH) {
    currentGuess += key;
    renderCurrentRow();
  }
}

function renderCurrentRow() {
  const r = guesses.length;
  for (let c = 0; c < WORD_LENGTH; c++) {
    const tile = document.getElementById(`tile-${r}-${c}`);
    const letter = currentGuess[c] || "";
    tile.textContent = letter;
    tile.classList.toggle("filled", !!letter);
    if (letter) {
      tile.classList.remove("pop");
      void tile.offsetWidth;
      tile.classList.add("pop");
    }
  }
}

function shakeRow() {
  const r = guesses.length;
  for (let c = 0; c < WORD_LENGTH; c++) {
    document.getElementById(`tile-${r}-${c}`).classList.add("shake");
  }
  setTimeout(() => {
    for (let c = 0; c < WORD_LENGTH; c++) {
      document.getElementById(`tile-${r}-${c}`).classList.remove("shake");
    }
  }, 400);
}

function evaluateGuess(guess) {
  const result = Array(WORD_LENGTH).fill("absent");
  const answerLetters = answer.split("");
  const used = Array(WORD_LENGTH).fill(false);

  for (let i = 0; i < WORD_LENGTH; i++) {
    if (guess[i] === answerLetters[i]) {
      result[i] = "correct";
      used[i] = true;
    }
  }
  for (let i = 0; i < WORD_LENGTH; i++) {
    if (result[i] === "correct") continue;
    const idx = answerLetters.findIndex((l, j) => l === guess[i] && !used[j]);
    if (idx !== -1) {
      result[i] = "present";
      used[idx] = true;
    }
  }
  return result;
}

function submitGuess() {
  if (currentGuess.length !== WORD_LENGTH) {
    showMessage("Letras insuficientes");
    shakeRow();
    return;
  }
  if (!WORDS.includes(currentGuess)) {
    showMessage("Palavra não está na lista");
    shakeRow();
    return;
  }

  const r = guesses.length;
  const result = evaluateGuess(currentGuess);

  result.forEach((state, c) => {
    const tile = document.getElementById(`tile-${r}-${c}`);
    setTimeout(() => {
      tile.classList.add("flip");
      setTimeout(() => tile.classList.add(state), 250);
    }, c * 250);
    updateKeyState(currentGuess[c], state);
  });

  guesses.push(currentGuess);
  const won = currentGuess === answer;
  const isLast = guesses.length === MAX_GUESSES;

  const totalDelay = WORD_LENGTH * 250 + 300;

  if (won) {
    setTimeout(() => {
      showMessage("Você acertou! 🎉", 0);
      endGame(true);
    }, totalDelay);
  } else if (isLast) {
    setTimeout(() => {
      showMessage(`Fim de jogo! A palavra era ${answer}`, 0);
      endGame(false);
    }, totalDelay);
  }

  currentGuess = "";
}

function updateKeyState(letter, state) {
  const btn = keyboardEl.querySelector(`[data-key="${letter}"]`);
  if (!btn) return;
  const priority = { absent: 0, present: 1, correct: 2 };
  const current = btn.dataset.state || "";
  if (!current || priority[state] > priority[current]) {
    btn.classList.remove("correct", "present", "absent");
    btn.classList.add(state);
    btn.dataset.state = state;
  }
}

function endGame(won) {
  gameOver = true;
  updateStats(won);
  setTimeout(() => openStats(), 1200);
}

function loadStats() {
  const raw = localStorage.getItem(STORAGE_KEY);
  return raw ? JSON.parse(raw) : { played: 0, wins: 0, streak: 0, bestStreak: 0 };
}

function saveStats(stats) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
}

function updateStats(won) {
  const stats = loadStats();
  stats.played += 1;
  if (won) {
    stats.wins += 1;
    stats.streak += 1;
    stats.bestStreak = Math.max(stats.bestStreak, stats.streak);
  } else {
    stats.streak = 0;
  }
  saveStats(stats);
}

function renderStats() {
  const stats = loadStats();
  document.getElementById("stat-played").textContent = stats.played;
  const winrate = stats.played ? Math.round((stats.wins / stats.played) * 100) : 0;
  document.getElementById("stat-winrate").textContent = `${winrate}%`;
  document.getElementById("stat-streak").textContent = stats.streak;
  document.getElementById("stat-best").textContent = stats.bestStreak;
}

function openStats() {
  renderStats();
  playAgainBtn.classList.toggle("hidden", !gameOver);
  statsModal.classList.remove("hidden");
}

function closeStats() {
  statsModal.classList.add("hidden");
}

function newGame() {
  answer = pickWord();
  guesses = [];
  currentGuess = "";
  gameOver = false;
  messageEl.textContent = "";
  buildBoard();
  buildKeyboard();
  closeStats();
  console.log("Resposta (debug):", answer);
}

document.addEventListener("keydown", (e) => {
  if (statsModal && !statsModal.classList.contains("hidden")) return;
  const key = e.key.toUpperCase();
  if (key === "ENTER") handleKey("ENTER");
  else if (key === "BACKSPACE") handleKey("BACK");
  else if (/^[A-Z]$/.test(key)) handleKey(key);
});

document.getElementById("stats-btn").addEventListener("click", openStats);
document.getElementById("close-stats").addEventListener("click", closeStats);
playAgainBtn.addEventListener("click", newGame);

newGame();
