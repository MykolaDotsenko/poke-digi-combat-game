import { $, game, live, menu, view } from './desk';
import { show } from './match';
import { stageName } from './words';

/** The match is over, and the two have something to settle before the page of results. Any button hurries them. */

const words = $('#scene');
/** Whoever still hammers the buttons must not miss it all, ticks. */
const DEAF = 45;
let then: (() => void) | null = null,
  left = 0,
  t = 0,
  world = live.world;
function close() {
  const go = then;
  then = null;
  delete game.dataset.scene;
  if (live.world !== world) return; // somebody has left already
  menu.hidden = false;
  go?.();
}
/** Lets them play and calls `next` when they are done; at once if there is nothing to play. `behind` = the page does not wait for them. */
export function part(next: () => void, behind = false) {
  const ticks = view.epilogue(live.world);
  if (!ticks || behind) return next();
  show('over');
  menu.replaceChildren();
  menu.hidden = true;
  const w = (world = live.world),
    [a, b] = [w.winner, 1 - w.winner].map((i) => (i && live.guest ? live.guest : stageName(w.f[i].char, w.f[i].form + 1)));
  words.innerHTML = `<small>${a === b ? `${a} і ще раз ${a}` : `${a} і ${b}`}</small><b>${view.playing}</b>`;
  game.dataset.scene = '1';
  then = next;
  left = ticks;
  t = 0;
}
/** Every tick. */
export function parted() {
  if (then && (++t > left || live.world !== world)) close();
}
/** Somebody has pressed something. Answers whether the scene has taken the press. */
export function hasten() {
  if (!then) return false;
  if (t > DEAF) close();
  return true;
}
