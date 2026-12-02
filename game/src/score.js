// Scoring a banked word: letter values, plus 5 per letter past the third,
// plus a chain bonus of 5 per word already banked in a row. A long word on a
// long chain is where the points live.
import { letterValue } from './letters.js';

export function scoreBankedWord(word, streak) {
  let letters = 0;
  for (const ch of word) letters += letterValue(ch);
  const lengthBonus = (word.length - 3) * 5;
  const chainBonus = streak * 5;
  return {
    total: letters + lengthBonus + chainBonus,
    letters,
    lengthBonus,
    chainBonus,
  };
}
