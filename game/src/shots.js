// The screenshot scenes behind ?shot=howto|play|banked|end. Each one plays the
// real rules forward from a fresh round, steered by a simple autopilot (bank
// the longest word the board can spell, shuffle when the board is dead), so
// every frame is what a short game really looks like and the same seed always
// gives the same frame.
import { findAnyWordPath } from './chain.js';
import { SCREEN_HOWTO, SCREEN_PLAY, SCREEN_OVER } from './render.js';

/** Bank the longest word the board can spell right now; false when none fits. */
function autopilotBank(round) {
  const exclude = new Set(round.chain.bankedWords().map((entry) => entry.word));
  const found = findAnyWordPath(round.grid.letters(), round.chain.requiredStartLetter(), exclude);
  if (found === null) return false;
  for (const cell of found.path) round.selectTile(cell.row, cell.col);
  return round.bankWord().ok;
}

/** Select (but do not bank) the longest word the board can spell right now. */
function autopilotSelect(round) {
  const exclude = new Set(round.chain.bankedWords().map((entry) => entry.word));
  const found = findAnyWordPath(round.grid.letters(), round.chain.requiredStartLetter(), exclude);
  if (found === null) return false;
  for (const cell of found.path) round.selectTile(cell.row, cell.col);
  return true;
}

/**
 * Set `round` to the named scene and return the screen to draw over it.
 * howto: the fresh title screen. play: two words banked, a third half-spelled.
 * banked: four words banked, the last one just flipped its tiles. end: a full
 * 10-word round, played to the end.
 */
export function stageWordweaveShot(name, round) {
  if (name !== 'play' && name !== 'banked' && name !== 'end') {
    return { screen: SCREEN_HOWTO };
  }
  if (name === 'play') {
    for (let i = 0; i < 2; i += 1) {
      if (!autopilotBank(round)) round.shuffleBoard(round.chain.requiredStartLetter());
    }
    if (!autopilotSelect(round)) {
      round.shuffleBoard(round.chain.requiredStartLetter());
      autopilotSelect(round);
    }
    return { screen: SCREEN_PLAY };
  }
  if (name === 'banked') {
    for (let i = 0; i < 4; i += 1) {
      if (!autopilotBank(round)) round.shuffleBoard(round.chain.requiredStartLetter());
    }
    return { screen: SCREEN_PLAY };
  }
  for (let step = 0; step < 400 && !round.isOver(); step += 1) {
    if (!autopilotBank(round)) round.shuffleBoard(round.chain.requiredStartLetter());
  }
  if (!round.isOver()) round.endRound('10 words banked — round complete!');
  return { screen: SCREEN_OVER };
}
