// shots.js — stages each screenshot scene by playing the real game forward:
// a fresh seeded board, real words found on that board, real submissions,
// the real loom shift and the real end-of-round card.
import { dealBoard, findAnyWord, findPathForWord } from './board.js';
import { LEXICON } from './words.js';

/**
 * Stage the named scene on the live game state. `game` carries the callbacks
 * from main.js. Returns true when a scene was staged.
 */
export function stageShot(name, state, game) {
  if (name === 'howto') {
    state.screen = 'howto';
    state.grid = dealBoard(game.seed);
    game.draw();
    return true;
  }
  if (name === 'play' || name === 'feedback' || name === 'end') {
    // Start a real round on a fixed seed, then weave real words on it.
    state.grid = dealBoard(game.seed);
    state.screen = 'play';
    state.timeLeft = 90;
    state.score = 0;
    state.accepted = [];
    state.chain = 1;
    state.bestChain = 1;
    state.bestWord = null;
    state.longestWord = '';
    state.previousWord = '';
    game.ui.howto.classList.add('dimmed');
    game.ui.endOverlay.classList.add('hidden');

    if (name === 'play') {
      // One word traced but not yet woven: the path thread is visible.
      const found = findAnyWord(state.grid, LEXICON);
      if (found) {
        for (const key of found.path) game.addCell(key);
        state.timeLeft = 74;
      }
      game.draw();
      return true;
    }
    if (name === 'feedback') {
      // Weave two chained words so the chain bonus banner is showing.
      weaveWords(state, game, 2);
      state.timeLeft = 61;
      game.draw();
      return true;
    }
    // end: weave several words, then show the real end-of-round card.
    weaveWords(state, game, 5);
    state.timeLeft = 0;
    game.endRound();
    game.draw();
    return true;
  }
  return false;
}

/** Weave up to `count` real words found on the live board, in a row. */
function weaveWords(state, game, count) {
  let woven = 0;
  let guard = 0;
  while (woven < count && guard < 40) {
    guard += 1;
    const chained = findChainedWord(state);
    const found = chained ?? findAnyWord(state.grid, LEXICON);
    if (!found) break;
    for (const key of found.path) game.addCell(key);
    const result = game.submitPath();
    if (result && result.ok) woven += 1;
    else break;
  }
}

/**
 * Find a playable word sharing a letter with the previous accepted word,
 * so the shot shows the thread-chain bonus. Longest first.
 */
function findChainedWord(state) {
  if (!state.previousWord) return null;
  const shared = new Set(state.previousWord.split(''));
  const candidates = LEXICON
    .filter((w) => w.length >= 4 && [...w].some((ch) => shared.has(ch)))
    .sort((a, b) => b.length - a.length);
  for (const word of candidates) {
    if (state.accepted.some((entry) => entry.word === word)) continue;
    const path = findPathForWord(state.grid, word);
    if (path) return { word, path };
  }
  return null;
}
