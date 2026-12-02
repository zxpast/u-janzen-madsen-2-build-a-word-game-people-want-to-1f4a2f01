// The chain rule and word validation: every word after the first must start
// with the last letter of the word before it, be 3+ letters, be in the list,
// and not already banked. Also the path search the grid deal and the
// autopilot use: spell a word by stepping to adjacent tiles, never reusing one.
import { CHAIN_WORDS_1500 } from './words.js';

export function makeWordChain() {
  const banked = [];

  function requiredStartLetter() {
    return banked.length === 0 ? null : banked[banked.length - 1].word.slice(-1);
  }

  return {
    /** Words banked so far, in order, each {word, points}. */
    bankedWords() {
      return banked.slice();
    },
    bankedCount() {
      return banked.length;
    },
    /** The letter the next word must start with, or null when any letter goes. */
    requiredStartLetter,
    /** Why a word cannot be banked, or {ok:true} when it can. */
    checkWord(word) {
      if (word.length < 3) return { ok: false, reason: 'too short — a word needs 3+ letters' };
      if (!wordIsInList(word)) return { ok: false, reason: `"${word}" is not in the word list` };
      const need = requiredStartLetter();
      if (need !== null && word[0] !== need) {
        return { ok: false, reason: `chain rule — the next word must start with ${need}` };
      }
      if (banked.some((entry) => entry.word === word)) {
        return { ok: false, reason: `"${word}" is already banked` };
      }
      return { ok: true, reason: '' };
    },
    bank(word, points) {
      banked.push({ word, points });
    },
    reset() {
      banked.length = 0;
    },
  };
}

/** The word list as a set, for O(1) checks. */
const WORD_SET = new Set(CHAIN_WORDS_1500);

/** Words longest first, so the autopilot finds the richest word on the board. */
const WORDS_LONGEST_FIRST = CHAIN_WORDS_1500.slice().sort((a, b) => b.length - a.length);

/** True when the word is in the list (case: the list holds lowercase words). */
export function wordIsInList(word) {
  return WORD_SET.has(word.toLowerCase());
}

/**
 * A path of adjacent tiles (incl. diagonals, no tile twice) spelling `word`
 * on `matrix`, or null when the board cannot spell it.
 */
export function findWordPath(matrix, word) {
  const size = matrix.length;
  const letters = word.toUpperCase().split('');
  const path = [];
  const used = new Set();
  function step(index, row, col) {
    if (matrix[row][col] !== letters[index]) return null;
    const key = row * size + col;
    if (used.has(key)) return null;
    used.add(key);
    path.push({ row, col });
    if (index === letters.length - 1) return path.slice();
    for (let dr = -1; dr <= 1; dr += 1) {
      for (let dc = -1; dc <= 1; dc += 1) {
        if (dr === 0 && dc === 0) continue;
        const r = row + dr;
        const c = col + dc;
        if (r < 0 || r >= size || c < 0 || c >= size) continue;
        const found = step(index + 1, r, c);
        if (found !== null) return found;
      }
    }
    used.delete(key);
    path.pop();
    return null;
  }
  for (let row = 0; row < size; row += 1) {
    for (let col = 0; col < size; col += 1) {
      const found = step(0, row, col);
      if (found !== null) return found;
    }
  }
  return null;
}

/**
 * The longest word from the list that the board can spell (optionally starting
 * with `requiredStart`), with its tile path — or null when the board is dead.
 * Words in `exclude` (already banked) are never returned.
 */
export function findAnyWordPath(matrix, requiredStart, exclude) {
  for (const word of WORDS_LONGEST_FIRST) {
    if (requiredStart !== null && word[0] !== requiredStart.toLowerCase()) continue;
    if (exclude !== undefined && exclude.has(word.toUpperCase())) continue;
    const path = findWordPath(matrix, word);
    if (path !== null) return { word: word.toUpperCase(), path };
  }
  return null;
}
