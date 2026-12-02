// The 5x5 letter grid: deal it, read neighbours, flip spent tiles, shuffle it.
// Letters are dealt from an English-frequency bag, and a deal is only accepted
// when at least one word from the list can be spelled on it, so a round never
// opens with a dead board.
import { flipLetterAfterBank } from './letters.js';
import { findAnyWordPath } from './chain.js';

export function makeLetterGrid(random) {
  const SIZE = 5;
  const BAG =
    'EEEEEEEEEEEEAAAAAAAAAIIIIIIIIIOOOOOOOONNNNNNRRRRRRTTTTTTLLLLSSSSUUUUDDDDGGGBBCCMMPPFFHHVVWWYYKJXQZ';
  let tiles = dealTiles();

  function dealTiles(keepLetter) {
    for (let attempt = 0; attempt < 40; attempt += 1) {
      const letters = [];
      for (let i = 0; i < SIZE * SIZE; i += 1) {
        letters.push(BAG[Math.floor(random() * BAG.length)]);
      }
      if (keepLetter !== undefined) {
        letters[Math.floor(random() * letters.length)] = keepLetter;
      }
      const matrix = [];
      for (let row = 0; row < SIZE; row += 1) {
        matrix.push(letters.slice(row * SIZE, (row + 1) * SIZE));
      }
      if (findAnyWordPath(matrix, null)) return matrix;
    }
    // Extremely unlikely fallback: a fixed grid that always holds a word.
    return [
      ['C', 'A', 'T', 'S', 'E'],
      ['D', 'O', 'G', 'R', 'A'],
      ['F', 'I', 'S', 'H', 'N'],
      ['B', 'I', 'R', 'D', 'O'],
      ['P', 'L', 'A', 'Y', 'S'],
    ];
  }

  function tileAt(row, col) {
    return tiles[row][col];
  }

  return {
    SIZE,
    /** The current letters as rows of 5. */
    letters() {
      return tiles.map((row) => row.slice());
    },
    tileAt,
    /** The 8 neighbours (incl. diagonals) of a cell, inside the board. */
    neighbours(row, col) {
      const out = [];
      for (let dr = -1; dr <= 1; dr += 1) {
        for (let dc = -1; dc <= 1; dc += 1) {
          if (dr === 0 && dc === 0) continue;
          const r = row + dr;
          const c = col + dc;
          if (r >= 0 && r < SIZE && c >= 0 && c < SIZE) out.push({ row: r, col: c });
        }
      }
      return out;
    },
    /** Flip every spent tile to its next letter; returns the new letters. */
    flipSpentTiles(path) {
      const flipped = [];
      for (const cell of path) {
        tiles[cell.row][cell.col] = flipLetterAfterBank(tiles[cell.row][cell.col]);
        flipped.push({ row: cell.row, col: cell.col, letter: tiles[cell.row][cell.col] });
      }
      return flipped;
    },
    /** Re-deal the board, keeping one tile of the chain letter so play can go on. */
    shuffleBoard(keepLetter) {
      tiles = dealTiles(keepLetter);
    },
  };
}

/** A tiny seeded random generator (mulberry32) so a seed replays one board. */
export function createSeededRandom(seed) {
  let state = seed >>> 0;
  return function seededRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
