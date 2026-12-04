// main.js — Letterloom's game state: rounds, word submission, the loom shift,
// thread chains, the 90-second timer and the end-of-round card.
import { BOARD_SIZE, dealBoard, findAnyWord, isLegalPath, shuttleShift, wordOfPath } from './board.js';
import { isWord, LEXICON } from './words.js';
import { scoreWord } from './scoring.js';
import { buildShell, renderBest, renderBoard, renderEnd, renderHud, renderPath, renderWordList, showFeedback, SCREEN_END, SCREEN_HOWTO, SCREEN_PLAY } from './render.js';
import { bindInput, canAppend } from './input.js';
import { playAccept, playChain, playEnd, playPick, playReject } from './audio.js';
import { stageShot } from './shots.js';

export const ROUND_SECONDS = 90;

const params = new URLSearchParams(window.location.search);
const seedParam = Number(params.get('seed'));
const seed = Number.isFinite(seedParam) && seedParam > 0 ? Math.floor(seedParam) : (Date.now() % 100000) + 1;

const state = {
  screen: SCREEN_HOWTO,
  grid: dealBoard(seed),
  path: [],
  cursor: '2,2',
  score: 0,
  timeLeft: ROUND_SECONDS,
  chain: 1,
  bestChain: 1,
  accepted: [],
  bestWord: null,
  longestWord: '',
  previousWord: '',
  timerId: null,
  startedAt: 0,
};

const ui = buildShell(document.getElementById('app'));
const input = bindInput(ui.board, {
  isPlaying: () => state.screen === SCREEN_PLAY,
  addCell: addCell,
  removeLast: removeLast,
  clearPath: clearPath,
  onCursor: (key) => { state.cursor = key; draw(); },
});

ui.startBtn.addEventListener('click', startRound);
ui.againBtn.addEventListener('click', startRound);
ui.submitBtn.addEventListener('click', submitPath);
ui.clearBtn.addEventListener('click', clearPath);
window.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && state.screen === SCREEN_PLAY && state.path.length > 0 && document.activeElement === document.body) {
    submitPath();
  }
});

function draw() {
  renderBoard(ui.board, state.grid, state.path, state.cursor);
  renderHud(ui, state);
  renderPath(ui, wordOfPath(state.grid, state.path));
  renderWordList(ui, state.accepted);
  renderBest(ui, state);
}

function startRound() {
  state.grid = dealBoard((Date.now() % 100000) + 1);
  state.path = [];
  state.score = 0;
  state.timeLeft = ROUND_SECONDS;
  state.chain = 1;
  state.bestChain = 1;
  state.accepted = [];
  state.bestWord = null;
  state.longestWord = '';
  state.previousWord = '';
  state.screen = SCREEN_PLAY;
  state.startedAt = Date.now();
  ui.endOverlay.classList.add('hidden');
  ui.howto.classList.add('dimmed');
  showFeedback(ui, 'Weave your first word — trace touching letters!', 'info');
  clearInterval(state.timerId);
  state.timerId = setInterval(tickTimer, 250);
  draw();
}

function tickTimer() {
  state.timeLeft = ROUND_SECONDS - (Date.now() - state.startedAt) / 1000;
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    endRound();
    return;
  }
  renderHud(ui, state);
}

function addCell(key) {
  if (state.screen !== SCREEN_PLAY) return;
  if (!canAppend(state.path, key)) {
    // Clicking the last cell again submits the word (mouse shortcut).
    if (state.path.length > 0 && state.path[state.path.length - 1] === key) submitPath();
    return;
  }
  state.path.push(key);
  playPick();
  draw();
}

function removeLast() {
  state.path.pop();
  draw();
}

function clearPath() {
  state.path = [];
  draw();
}

/** Submit the traced path as a word; validates, scores, shifts the loom. */
export function submitPath() {
  if (state.screen !== SCREEN_PLAY) return { ok: false, reason: 'not playing' };
  const word = wordOfPath(state.grid, state.path);
  if (state.path.length < 3 || !isLegalPath(state.path)) {
    showFeedback(ui, word ? `"${word}" — too short or broken path. Need 3+ touching letters.` : 'Trace at least 3 touching letters first.', 'bad');
    playReject();
    return { ok: false, reason: 'too short' };
  }
  if (state.accepted.some((entry) => entry.word === word)) {
    showFeedback(ui, `"${word}" — already woven this round. Find a new word!`, 'bad');
    playReject();
    clearPath();
    return { ok: false, reason: 'duplicate' };
  }
  if (!isWord(word)) {
    showFeedback(ui, `"${word}" — not in the lexicon. Try a real English word.`, 'bad');
    playReject();
    clearPath();
    return { ok: false, reason: 'not a word' };
  }
  const result = scoreWord(word, state.previousWord, state.chain);
  state.score += result.total;
  state.chain = result.chain;
  state.bestChain = Math.max(state.bestChain, result.chain);
  const entry = { word, points: result.total, chain: result.chain };
  state.accepted.push(entry);
  if (!state.bestWord || result.total > state.bestWord.points) state.bestWord = entry;
  if (word.length > state.longestWord.length) state.longestWord = word;
  const usedPath = [...state.path];
  state.grid = shuttleShift(state.grid, usedPath);
  state.previousWord = word;
  state.path = [];
  if (result.chain > 1) {
    showFeedback(ui, `✓ "${word}" +${result.total} — THREAD CHAIN ×${result.chain}! Shares ${result.shared.join(', ')} with "${state.accepted[state.accepted.length - 2]?.word ?? ''}". Loom shifted!`, 'chain');
    playChain();
  } else {
    showFeedback(ui, `✓ "${word}" +${result.total} pts (letters ${result.base}). Loom shifted — find the next word!`, 'good');
    playAccept();
  }
  draw();
  return { ok: true, word, ...result };
}

function endRound() {
  clearInterval(state.timerId);
  state.screen = SCREEN_END;
  state.path = [];
  playEnd();
  renderEnd(ui, state);
  draw();
}

// ---- screenshot staging: ?shot=howto|play|feedback|end&seed=N ----
// Plays the real game forward with the real rules so each frame is a true
// render of the code, then flags window.__shotReady for the screenshot tool.
const shot = params.get('shot');
if (shot) {
  const staged = stageShot(shot, state, { startRound, submitPath, addCell, endRound, draw, ui, seed });
  if (staged) window.__shotReady = true;
} else {
  draw();
}

// Test hooks (used by the headless play-test, not by players).
window.__letterloom = {
  state,
  startRound,
  submitPath,
  addCell,
  clearPath,
  findAnyWord: () => findAnyWord(state.grid, LEXICON),
  endRound,
};
