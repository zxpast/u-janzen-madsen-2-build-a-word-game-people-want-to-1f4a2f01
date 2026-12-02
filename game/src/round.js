// One round of WORDWEAVE: the grid, the chain, the selection, the score, the
// clock. A round ends when 10 words are banked, the 180-second timer runs out,
// or the player ends it early. Selecting tiles, banking, shuffling and ending
// all go through here, so the renderer and the autopilot see the same rules.
import { makeLetterGrid } from './grid.js';
import { makeWordChain, findWordPath } from './chain.js';
import { scoreBankedWord } from './score.js';

export function makeWordweaveRound(random) {
  const grid = makeLetterGrid(random);
  const chain = makeWordChain();
  let selection = [];
  let typed = '';
  let feedback = 'Spell your first word — any letter goes.';
  let feedbackGood = true;
  let score = 0;
  let letterPoints = 0;
  let lengthPoints = 0;
  let chainPoints = 0;
  let shuffles = 0;
  let timeLeft = ROUND_SECONDS;
  let over = false;
  let overReason = '';
  let lastFlipped = [];
  let flippedAt = 0;

  function currentWord() {
    return selection.map((cell) => grid.tileAt(cell.row, cell.col)).join('');
  }

  function isAdjacent(cell) {
    if (selection.length === 0) return true;
    const last = selection[selection.length - 1];
    return Math.abs(cell.row - last.row) <= 1 && Math.abs(cell.col - last.col) <= 1;
  }

  function isSelected(cell) {
    return selection.some((c) => c.row === cell.row && c.col === cell.col);
  }

  return {
    grid,
    chain,
    /** Tiles selected so far, in order. */
    selection() {
      return selection.slice();
    },
    currentWord,
    feedback() {
      return { text: feedback, good: feedbackGood };
    },
    score() {
      return score;
    },
    scoreParts() {
      return { letters: letterPoints, length: lengthPoints, chain: chainPoints, shuffles };
    },
    timeLeft() {
      return Math.max(0, Math.ceil(timeLeft));
    },
    isOver() {
      return over;
    },
    overReason() {
      return overReason;
    },
    /** Tiles flipped by the last bank, for the flash effect, with their time. */
    lastFlipped() {
      return { cells: lastFlipped, at: flippedAt };
    },
    /** Pick a tile: first tap of a word, or an adjacent tile after it. */
    selectTile(row, col) {
      if (over) return false;
      const cell = { row, col };
      if (isSelected(cell)) return false;
      if (!isAdjacent(cell)) {
        feedback = 'Tiles must touch — pick a neighbour of the last tile.';
        feedbackGood = false;
        return false;
      }
      selection.push(cell);
      typed = currentWord();
      feedback = `${currentWord()} — ENTER to bank, BACKSPACE to undo.`;
      feedbackGood = true;
      return true;
    },
    /**
     * Keyboard play: type a letter and the game finds a path spelling the whole
     * typed word on the board — so typing never strands you on a dead tile the
     * way a greedy neighbour-pick would. A letter the board cannot spell after
     * what you typed is refused and the word stays as it was.
     */
    selectLetter(letter) {
      if (over) return false;
      const candidate = typed + letter.toUpperCase();
      const path = findWordPath(grid.letters(), candidate);
      if (path === null) {
        feedback = `Can't spell "${candidate}" on this board — try another letter.`;
        feedbackGood = false;
        return false;
      }
      selection = path;
      typed = candidate;
      feedback = `${candidate} — ENTER to bank, BACKSPACE to undo.`;
      feedbackGood = true;
      return true;
    },
    undoTile() {
      selection.pop();
      typed = currentWord();
      feedback = selection.length === 0 ? 'Selection cleared.' : `${currentWord()} — keep spelling.`;
      feedbackGood = true;
    },
    clearSelection() {
      selection = [];
      typed = '';
      feedback = 'Selection cleared.';
      feedbackGood = true;
    },
    /** Bank the selected word when the chain rule and the list allow it. */
    bankWord() {
      if (over) return { ok: false, reason: 'The round is over.' };
      const word = currentWord();
      const check = chain.checkWord(word);
      if (!check.ok) {
        feedback = check.reason;
        feedbackGood = false;
        return { ok: false, reason: check.reason };
      }
      const parts = scoreBankedWord(word, chain.bankedCount());
      chain.bank(word, parts.total);
      score += parts.total;
      letterPoints += parts.letters;
      lengthPoints += parts.lengthBonus;
      chainPoints += parts.chainBonus;
      lastFlipped = grid.flipSpentTiles(selection);
      flippedAt = Date.now();
      selection = [];
      typed = '';
      if (chain.bankedCount() >= TEN_WORD_ROUND) {
        over = true;
        overReason = '10 words banked — round complete!';
        feedback = `+${parts.total}  ${word} banked! Round complete.`;
      } else {
        const need = chain.requiredStartLetter();
        feedback = `+${parts.total}  ${word} banked! Next word must start with ${need}.`;
      }
      feedbackGood = true;
      return { ok: true, word, points: parts.total };
    },
    /** Re-deal the board (keeps the chain letter); costs 10 points, never below 0. */
    shuffleBoard() {
      if (over) return false;
      grid.shuffleBoard(chain.requiredStartLetter() ?? undefined);
      score = Math.max(0, score - SHUFFLE_COST);
      shuffles += 1;
      selection = [];
      typed = '';
      feedback = `Board shuffled (−${SHUFFLE_COST} pts). The chain letter is still on the board.`;
      feedbackGood = true;
      return true;
    },
    endRound(reason) {
      if (over) return;
      over = true;
      overReason = reason;
    },
    /** Advance the clock; the timer ends the round at zero. */
    tick(dt) {
      if (over) return;
      timeLeft -= dt;
      if (timeLeft <= 0) {
        timeLeft = 0;
        over = true;
        overReason = 'Time ran out!';
      }
    },
  };
}

/** Words to bank to finish a round. */
export const TEN_WORD_ROUND = 10;

/** Seconds on the clock per round. */
export const ROUND_SECONDS = 180;

/** Points a shuffle costs. */
export const SHUFFLE_COST = 10;
