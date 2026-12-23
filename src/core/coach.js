// What a new player is shown, and when. Everything arrives one step at a time.

// Finished levels needed before each action button is always there.
const LEARNED = { undo: 1, finish: 1, hint: 2, reset: 3 };

// Before that, Undo and Reveal still appear at the moment they are the way forward.
export function buttonsFor(finished, { solved, dead }) {
  const buttons = Object.fromEntries(Object.entries(LEARNED).map(([id, n]) => [id, finished >= n]));
  return { ...buttons, undo: buttons.undo || dead, finish: buttons.finish || solved };
}

// Moves the pointing hand demonstrates, by level index: all of the first level, then the first fold.
const LED = { 0: Infinity, 10: 1 };
export const coached = (index, moves, finishedBefore) => !finishedBefore && moves < (LED[index] ?? 0);
