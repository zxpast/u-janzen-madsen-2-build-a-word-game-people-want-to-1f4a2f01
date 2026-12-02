// Boot and the one loop: the game moves between four screens (how-to, play,
// paused, round over), the round advances on a 180-second clock, and the
// renderer paints what is there. A fresh round is a fresh grid, a fresh chain
// and a fresh clock.
//
// ?seed=N fixes the board. ?shot=howto|play|banked|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { createSeededRandom } from './grid.js';
import { makeWordweaveRound } from './round.js';
import { createTileInput } from './input.js';
import { makeWordweaveRenderer, SCREEN_HOWTO, SCREEN_PLAY, SCREEN_PAUSED, SCREEN_OVER } from './render.js';
import { stageWordweaveShot } from './shots.js';

const GAME = 'Wordweave: 10 words, 1 chain, a rewriting grid';

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function announce(message) {
  status.textContent = message;
}

const STEP = 1 / 60;
const MAX_FRAME = 0.25;
const BEST_KEY = 'wordweave.best';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = makeWordweaveRenderer(canvas);
let round = makeWordweaveRound(createSeededRandom(seed));
let best = readBest();
let isNewBest = false;

function runShot(name) {
  const staged = stageWordweaveShot(name, round);
  let painted = 0;
  function paint() {
    renderer.draw(staged.screen, round, best, Date.now(), false);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createTileInput(canvas, {
    onPoint(clientX, clientY, cssW, cssH) {
      const layout = renderer.layout();
      const x = (clientX - layout.offsetX) / layout.scale;
      const y = (clientY - layout.offsetY) / layout.scale;
      handlePoint(x, y);
    },
    onLetter(letter) {
      if (screen === SCREEN_PLAY) round.selectLetter(letter);
    },
    onBank() {
      if (screen === SCREEN_PLAY) round.bankWord();
    },
    onUndo() {
      if (screen === SCREEN_PLAY) round.undoTile();
    },
    onClear() {
      if (screen === SCREEN_PLAY) round.clearSelection();
    },
    onShuffle() {
      if (screen === SCREEN_PLAY) round.shuffleBoard();
    },
    onEnd() {
      if (screen === SCREEN_PLAY) {
        round.endRound('Round ended early.');
        finishRound();
      }
    },
    onPause() {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    },
    onConfirm() {
      if (screen === SCREEN_HOWTO || screen === SCREEN_OVER) startRound();
      else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    },
  });

  let screen = SCREEN_HOWTO;
  let accumulator = 0;
  let last = performance.now();

  function startRound() {
    round = makeWordweaveRound(createSeededRandom(Math.floor(Math.random() * 4294967296)));
    isNewBest = false;
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Spell your first word — any letter goes.');
  }

  function finishRound() {
    screen = SCREEN_OVER;
    if (round.score() > best) {
      best = round.score();
      isNewBest = true;
      saveBest(best);
    }
    announce(`Round over. Score ${round.score()}. Best ${best}.`);
  }

  function handlePoint(x, y) {
    if (screen === SCREEN_HOWTO || screen === SCREEN_OVER) {
      startRound();
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    const layout = renderer.layout();
    const shuffle = layout.buttons.shuffle;
    const end = layout.buttons.end;
    if (x >= shuffle.x && x <= shuffle.x + shuffle.w && y >= shuffle.y && y <= shuffle.y + shuffle.h) {
      round.shuffleBoard();
      return;
    }
    if (x >= end.x && x <= end.x + end.w && y >= end.y && y <= end.y + end.h) {
      round.endRound('Round ended early.');
      finishRound();
      return;
    }
    const grid = layout.grid;
    const col = Math.floor((x - grid.x) / (grid.tile + grid.gap));
    const row = Math.floor((y - grid.y) / (grid.tile + grid.gap));
    if (row < 0 || row >= 5 || col < 0 || col >= 5) return;
    const tileX = grid.x + col * (grid.tile + grid.gap);
    const tileY = grid.y + row * (grid.tile + grid.gap);
    if (x > tileX + grid.tile || y > tileY + grid.tile) return;
    round.selectTile(row, col);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP) {
        round.tick(STEP);
        accumulator -= STEP;
        if (round.isOver()) {
          finishRound();
          break;
        }
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(screen, round, best, Date.now(), isNewBest);
  }

  // Leaving the tab pauses a running game rather than letting the clock run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Wordweave. Press Space or click to play.');
  requestAnimationFrame(frame);
}

// A small handle for the maker's own play-tests (drives clicks from a script).
window.__wordweave = {
  get round() {
    return round;
  },
  layout() {
    return renderer.layout();
  },
};

if (shot) runShot(shot);
else runGame();
