// scoring.js — Letterloom scoring: rare letters pay more, longer words pay a
// length bonus, and words that share a letter with the previous word pay a
// thread-chain multiplier that grows with the streak.
import { LETTER_POINTS } from './words.js';

/** Sum of the letters' rarity values. */
export function letterPoints(word) {
  return word.toUpperCase().split('').reduce((sum, ch) => sum + (LETTER_POINTS[ch] ?? 1), 0);
}

/** Length bonus: +25% per letter past the third, rounded down. */
export function lengthBonus(word) {
  return 1 + 0.25 * Math.max(0, word.length - 3);
}

/** Letters the word shares with the previous accepted word. */
export function sharedLetters(word, previousWord) {
  if (!previousWord) return [];
  const prev = new Set(previousWord.toUpperCase().split(''));
  return [...new Set(word.toUpperCase().split(''))].filter((ch) => prev.has(ch));
}

/**
 * Score one accepted word. Returns { base, chain, multiplier, total, shared }.
 * chain is the new chain streak (1 when the word shares nothing with the
 * previous one); the multiplier is the chain count itself.
 */
export function scoreWord(word, previousWord, previousChain) {
  const shared = sharedLetters(word, previousWord);
  const chain = shared.length > 0 ? previousChain + 1 : 1;
  const base = Math.floor(letterPoints(word) * lengthBonus(word));
  const total = base * chain;
  return { base, chain, multiplier: chain, total, shared };
}
