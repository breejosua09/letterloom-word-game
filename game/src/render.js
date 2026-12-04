// render.js — draws Letterloom's screens into the DOM: the how-to-play panel,
// the live board with its path thread, the feedback banner, and the round end.
import { BOARD_SIZE, cellKey } from './board.js';
import { LETTER_POINTS } from './words.js';

export const SCREEN_HOWTO = 'howto';
export const SCREEN_PLAY = 'play';
export const SCREEN_END = 'end';

/** Build the static page skeleton once; returns handles to every live element. */
export function buildShell(root) {
  root.innerHTML = `
    <header class="topbar">
      <div class="brand"><span class="logo">🧵</span><div><h1>LETTERLOOM</h1><p class="tag">Weave words. Shift the loom. Chain the thread.</p></div></div>
      <div class="hud">
        <div class="hud-box"><span class="hud-label">SCORE</span><strong id="hud-score">0</strong></div>
        <div class="hud-box"><span class="hud-label">TIME</span><strong id="hud-time">1:30</strong></div>
        <div class="hud-box"><span class="hud-label">CHAIN</span><strong id="hud-chain">×1</strong></div>
        <div class="hud-box"><span class="hud-label">WORDS</span><strong id="hud-words">0</strong></div>
      </div>
    </header>
    <main class="layout">
      <section class="board-col">
        <div id="board" class="board" aria-label="Letter grid"></div>
        <div class="pathbar">
          <div id="path-word" class="path-word">Trace letters to weave…</div>
          <div class="path-actions">
            <button id="btn-submit" type="button">✓ Weave word</button>
            <button id="btn-clear" type="button">✕ Clear</button>
          </div>
        </div>
        <div id="feedback" class="feedback" role="status"></div>
      </section>
      <aside class="side-col">
        <div class="panel howto-panel" id="howto-panel">
          <h2>HOW TO PLAY</h2>
          <ol>
            <li><b>Trace a word</b> — click or drag across touching letters (sides &amp; diagonals). Min 3 letters.</li>
            <li><b>Weave it</b> — press <b>Enter</b> or the Weave button. Real words score; the loom then <b>shifts</b>: every row you used slides left, every column slides up.</li>
            <li><b>Chain the thread</b> — a word sharing a letter with the last word multiplies its points (×2, ×3…). Rare letters (J Q X Z) pay up to 10.</li>
            <li><b>90 seconds</b> — most points wins the round. Keys: arrows move, <b>Space</b> picks a letter, <b>Backspace</b> undoes, <b>Esc</b> clears.</li>
          </ol>
          <p class="twist">✦ THE TWIST: the board never sits still — every word you weave re-threads the loom, so the next word must be found on a shifted board.</p>
          <button id="btn-start" type="button" class="big">▶ Start weaving — 90s</button>
        </div>
        <div class="panel words-panel">
          <h2>WOVEN WORDS <span id="words-count">0</span></h2>
          <ul id="words-list" class="words-list"><li class="empty">No words yet — weave your first!</li></ul>
        </div>
        <div class="panel best-panel">
          <h2>ROUND BEST</h2>
          <p>Best word: <strong id="best-word">—</strong></p>
          <p>Longest word: <strong id="best-longest">—</strong></p>
          <p>Best chain: <strong id="best-chain">×1</strong></p>
        </div>
      </aside>
    </main>
    <div id="end-overlay" class="end-overlay hidden">
      <div class="end-card">
        <h2>⏱ TIME'S UP — ROUND OVER</h2>
        <p class="end-score"><span>FINAL SCORE</span><strong id="end-score">0</strong></p>
        <dl class="end-stats">
          <div><dt>Words woven</dt><dd id="end-words">0</dd></div>
          <div><dt>Best word</dt><dd id="end-best">—</dd></div>
          <div><dt>Longest word</dt><dd id="end-longest">—</dd></div>
          <div><dt>Best chain</dt><dd id="end-chain">×1</dd></div>
        </dl>
        <p id="end-verdict" class="end-verdict"></p>
        <button id="btn-again" type="button" class="big">↻ Weave again</button>
      </div>
    </div>`;
  return {
    board: root.querySelector('#board'),
    score: root.querySelector('#hud-score'),
    time: root.querySelector('#hud-time'),
    chain: root.querySelector('#hud-chain'),
    wordsCount: root.querySelector('#hud-words'),
    pathWord: root.querySelector('#path-word'),
    feedback: root.querySelector('#feedback'),
    wordsList: root.querySelector('#words-list'),
    wordsCountSide: root.querySelector('#words-count'),
    bestWord: root.querySelector('#best-word'),
    bestLongest: root.querySelector('#best-longest'),
    bestChain: root.querySelector('#best-chain'),
    howto: root.querySelector('#howto-panel'),
    startBtn: root.querySelector('#btn-start'),
    submitBtn: root.querySelector('#btn-submit'),
    clearBtn: root.querySelector('#btn-clear'),
    endOverlay: root.querySelector('#end-overlay'),
    endScore: root.querySelector('#end-score'),
    endWords: root.querySelector('#end-words'),
    endBest: root.querySelector('#end-best'),
    endLongest: root.querySelector('#end-longest'),
    endChain: root.querySelector('#end-chain'),
    endVerdict: root.querySelector('#end-verdict'),
    againBtn: root.querySelector('#btn-again'),
  };
}

/** Render the 5x5 grid; `path` cells get the thread highlight in order. */
export function renderBoard(el, grid, path, cursorKey) {
  el.innerHTML = '';
  for (let row = 0; row < BOARD_SIZE; row += 1) {
    for (let col = 0; col < BOARD_SIZE; col += 1) {
      const key = cellKey(row, col);
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = 'tile';
      tile.dataset.key = key;
      tile.dataset.row = String(row);
      tile.dataset.col = String(col);
      const order = path.indexOf(key);
      if (order >= 0) {
        tile.classList.add('in-path');
        tile.style.setProperty('--order', String(order + 1));
      }
      if (key === cursorKey) tile.classList.add('cursor');
      tile.innerHTML = `<span class="letter">${grid[row][col]}</span><span class="points">${LETTER_POINTS[grid[row][col]]}</span>${order >= 0 ? `<span class="step">${order + 1}</span>` : ''}`;
      el.appendChild(tile);
    }
  }
}

/** Update score, timer, chain and word count in the HUD. */
export function renderHud(ui, state) {
  ui.score.textContent = String(state.score);
  const seconds = Math.max(0, Math.ceil(state.timeLeft));
  ui.time.textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  ui.time.classList.toggle('low', seconds <= 10);
  ui.chain.textContent = `×${Math.max(1, state.chain)}`;
  ui.wordsCount.textContent = String(state.accepted.length);
  ui.wordsCountSide.textContent = String(state.accepted.length);
}

/** Show the current path as a word, or the hint text when empty. */
export function renderPath(ui, word) {
  ui.pathWord.textContent = word || 'Trace letters to weave…';
  ui.pathWord.classList.toggle('has-word', word.length > 0);
}

/** Show a feedback message; kind is 'good', 'chain', 'bad' or 'info'. */
export function showFeedback(ui, text, kind) {
  ui.feedback.textContent = text;
  ui.feedback.className = `feedback ${kind}`;
}

/** List the accepted words with their points, newest first. */
export function renderWordList(ui, accepted) {
  ui.wordsList.innerHTML = '';
  if (accepted.length === 0) {
    const li = document.createElement('li');
    li.className = 'empty';
    li.textContent = 'No words yet — weave your first!';
    ui.wordsList.appendChild(li);
    return;
  }
  for (const entry of [...accepted].reverse()) {
    const li = document.createElement('li');
    li.innerHTML = `<span class="w">${entry.word}</span><span class="pts">+${entry.points}${entry.chain > 1 ? ` · chain ×${entry.chain}` : ''}</span>`;
    ui.wordsList.appendChild(li);
  }
}

/** Update the round-best panel. */
export function renderBest(ui, state) {
  ui.bestWord.textContent = state.bestWord ? `${state.bestWord.word} (+${state.bestWord.points})` : '—';
  ui.bestLongest.textContent = state.longestWord || '—';
  ui.bestChain.textContent = `×${Math.max(1, state.bestChain)}`;
}

/** Fill and show the end-of-round card. */
export function renderEnd(ui, state) {
  ui.endScore.textContent = String(state.score);
  ui.endWords.textContent = String(state.accepted.length);
  ui.endBest.textContent = state.bestWord ? `${state.bestWord.word} (+${state.bestWord.points})` : '—';
  ui.endLongest.textContent = state.longestWord || '—';
  ui.endChain.textContent = `×${Math.max(1, state.bestChain)}`;
  const verdict = state.score >= 200 ? 'Master Weaver! The loom bows to you. 🧵'
    : state.score >= 120 ? 'Fine weaving — the thread held strong.'
    : state.score >= 60 ? 'A good first weave. Chain more words next round!'
    : 'The loom is patient. Weave again and chain your words!';
  ui.endVerdict.textContent = verdict;
  ui.endOverlay.classList.remove('hidden');
}
