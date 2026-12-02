// Letter values and the flip rule. Values follow the familiar Scrabble scale so
// a rare letter is worth chasing; the flip rule is the game's twist: a tile
// spent in a banked word becomes the NEXT letter of the alphabet (Z wraps to
// A), so the board rewrites itself as you play.
export const TWENTY_SIX_LETTER_VALUES = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1,
  M: 3, N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8,
  Y: 4, Z: 10,
};

/** The point value of one letter tile. */
export function letterValue(letter) {
  return TWENTY_SIX_LETTER_VALUES[letter] ?? 1;
}

/** The letter a spent tile flips to: the next letter of the alphabet, Z -> A. */
export function flipLetterAfterBank(letter) {
  return letter === 'Z' ? 'A' : String.fromCharCode(letter.charCodeAt(0) + 1);
}

/** True for a single capital letter A-Z. */
export function isLetterTile(letter) {
  return typeof letter === 'string' && letter.length === 1 && letter >= 'A' && letter <= 'Z';
}
