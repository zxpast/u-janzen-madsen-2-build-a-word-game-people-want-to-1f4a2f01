// Keyboard and pointer input for WORDWEAVE. Clicks arrive as raw canvas points
// (the game hit-tests buttons and tiles); keys are translated to game actions:
// letters spell, ENTER banks, BACKSPACE undoes a tile, ESC clears, S shuffles,
// X ends the round, P pauses, SPACE confirms.
export function createTileInput(canvas, hooks) {
  const LETTERS = new Set('ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''));

  window.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const code = event.code;
    if (code === 'Enter') {
      hooks.onBank?.();
      event.preventDefault();
    } else if (code === 'Backspace') {
      hooks.onUndo?.();
      event.preventDefault();
    } else if (code === 'Escape') {
      hooks.onClear?.();
      event.preventDefault();
    } else if (code === 'Space') {
      hooks.onConfirm?.();
      event.preventDefault();
    } else if (code === 'KeyS') {
      hooks.onShuffle?.();
    } else if (code === 'KeyX') {
      hooks.onEnd?.();
    } else if (code === 'KeyP') {
      hooks.onPause?.();
    } else if (code.startsWith('Key') && LETTERS.has(code.slice(3))) {
      hooks.onLetter?.(code.slice(3));
    }
  });

  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    hooks.onPoint?.(event.clientX - rect.left, event.clientY - rect.top, rect.width, rect.height);
  });

  return {};
}
