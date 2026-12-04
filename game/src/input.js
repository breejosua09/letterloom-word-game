// input.js — mouse, touch-drag and keyboard path input for Letterloom.
// The board is a grid of .tile buttons; a path is an ordered list of cell keys.
import { areAdjacent, cellKey, parseKey } from './board.js';

/**
 * Wire up the board. `hooks` supplies the game callbacks:
 * addCell(key), removeLast(), clearPath(), submitPath(), and isPlaying().
 * Returns { setCursor(key), cursorKey() } for keyboard navigation.
 */
export function bindInput(boardEl, hooks) {
  let dragging = false;
  let cursor = cellKey(2, 2);

  function tileFromEvent(event) {
    const el = event.target.closest ? event.target.closest('.tile') : null;
    return el && boardEl.contains(el) ? el : null;
  }

  boardEl.addEventListener('pointerdown', (event) => {
    if (!hooks.isPlaying()) return;
    const tile = tileFromEvent(event);
    if (!tile) return;
    dragging = true;
    hooks.addCell(tile.dataset.key);
    event.preventDefault();
  });

  boardEl.addEventListener('pointerover', (event) => {
    if (!dragging || !hooks.isPlaying()) return;
    const tile = tileFromEvent(event);
    if (tile) hooks.addCell(tile.dataset.key);
  });

  window.addEventListener('pointerup', () => { dragging = false; });

  boardEl.addEventListener('click', (event) => {
    if (!hooks.isPlaying()) return;
    const tile = tileFromEvent(event);
    if (tile) hooks.addCell(tile.dataset.key);
  });

  /** Keyboard play: arrows move the cursor, Space picks, Backspace undoes. */
  function onKey(event) {
    if (!hooks.isPlaying()) return;
    const [row, col] = parseKey(cursor);
    if (event.key.startsWith('Arrow')) {
      event.preventDefault();
      const dr = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
      const dc = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
      const nr = Math.min(4, Math.max(0, row + dr));
      const nc = Math.min(4, Math.max(0, col + dc));
      cursor = cellKey(nr, nc);
      hooks.onCursor(cursor);
    } else if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      hooks.addCell(cursor);
    } else if (event.key === 'Backspace') {
      event.preventDefault();
      hooks.removeLast();
    } else if (event.key === 'Escape') {
      hooks.clearPath();
    }
  }
  window.addEventListener('keydown', onKey);

  return {
    cursorKey() { return cursor; },
    setCursor(key) { cursor = key; hooks.onCursor(key); },
  };
}

/** Is `key` a legal next step for the current path (adjacent, unused)? */
export function canAppend(path, key) {
  if (path.includes(key)) return false;
  if (path.length === 0) return true;
  return areAdjacent(path[path.length - 1], key);
}
