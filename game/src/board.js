// board.js — the 5x5 letter loom: dealing, adjacency, path lookup and the
// shuttle shift that makes the board move after every accepted word.
import { LETTER_BAG } from './words.js';

export const BOARD_SIZE = 5;

/** Deterministic RNG (mulberry32) so a seed always deals the same board. */
export function makeRng(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Deal a fresh 5x5 grid of letters from the weighted letter bag. */
export function dealBoard(seed) {
  const rng = makeRng(seed);
  const grid = [];
  for (let row = 0; row < BOARD_SIZE; row += 1) {
    const line = [];
    for (let col = 0; col < BOARD_SIZE; col += 1) {
      line.push(LETTER_BAG[Math.floor(rng() * LETTER_BAG.length)]);
    }
    grid.push(line);
  }
  return grid;
}

/** Cell key "row,col" used by the path and the renderer. */
export function cellKey(row, col) {
  return `${row},${col}`;
}

/** Parse a cell key back into [row, col]. */
export function parseKey(key) {
  const [row, col] = key.split(',').map(Number);
  return [row, col];
}

/** True when two cells touch (8-way: sides and diagonals). */
export function areAdjacent(a, b) {
  const [ar, ac] = parseKey(a);
  const [br, bc] = parseKey(b);
  return Math.abs(ar - br) <= 1 && Math.abs(ac - bc) <= 1 && !(ar === br && ac === bc);
}

/** The word spelled by a path of cell keys on the grid. */
export function wordOfPath(grid, path) {
  return path.map((key) => {
    const [row, col] = parseKey(key);
    return grid[row][col];
  }).join('');
}

/** True when every step of the path is adjacent and no cell is reused. */
export function isLegalPath(path) {
  const seen = new Set();
  for (let i = 0; i < path.length; i += 1) {
    if (seen.has(path[i])) return false;
    seen.add(path[i]);
    if (i > 0 && !areAdjacent(path[i - 1], path[i])) return false;
  }
  return true;
}

/**
 * The loom shift: after a word is accepted, every row that gave a letter
 * slides one step left (wrapping) and every column that gave a letter slides
 * one step up (wrapping). The board keeps its letters but changes shape,
 * so the next word must be found on a moved loom.
 */
export function shuttleShift(grid, path) {
  const next = grid.map((row) => [...row]);
  const rowsUsed = new Set();
  const colsUsed = new Set();
  for (const key of path) {
    const [row, col] = parseKey(key);
    rowsUsed.add(row);
    colsUsed.add(col);
  }
  for (const row of rowsUsed) {
    const first = next[row][0];
    for (let col = 0; col < BOARD_SIZE - 1; col += 1) next[row][col] = next[row][col + 1];
    next[row][BOARD_SIZE - 1] = first;
  }
  for (const col of colsUsed) {
    const first = next[0][col];
    for (let row = 0; row < BOARD_SIZE - 1; row += 1) next[row][col] = next[row + 1][col];
    next[BOARD_SIZE - 1][col] = first;
  }
  return next;
}

/**
 * Find one legal path spelling `word` on the grid (depth-first search).
 * Returns the path of cell keys, or null when the word is not on the board.
 * Used by the screenshot autopilot and by keyboard play.
 */
export function findPathForWord(grid, word) {
  const letters = word.toUpperCase().split('');
  const visited = new Set();
  function search(row, col, index, path) {
    if (grid[row][col] !== letters[index]) return null;
    const key = cellKey(row, col);
    if (visited.has(key)) return null;
    visited.add(key);
    path.push(key);
    if (index === letters.length - 1) return [...path];
    for (let dr = -1; dr <= 1; dr += 1) {
      for (let dc = -1; dc <= 1; dc += 1) {
        if (dr === 0 && dc === 0) continue;
        const nr = row + dr;
        const nc = col + dc;
        if (nr < 0 || nr >= BOARD_SIZE || nc < 0 || nc >= BOARD_SIZE) continue;
        const found = search(nr, nc, index + 1, path);
        if (found) return found;
      }
    }
    path.pop();
    visited.delete(key);
    return null;
  }
  for (let row = 0; row < BOARD_SIZE; row += 1) {
    for (let col = 0; col < BOARD_SIZE; col += 1) {
      if (grid[row][col] !== letters[0]) continue;
      const found = search(row, col, 0, []);
      if (found) return found;
    }
  }
  return null;
}

/** First playable word on the board, preferring longer words. */
export function findAnyWord(grid, lexicon) {
  const byLength = [...lexicon].sort((a, b) => b.length - a.length);
  for (const word of byLength) {
    const path = findPathForWord(grid, word);
    if (path) return { word, path };
  }
  return null;
}
