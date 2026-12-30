import { $, game, live, menu, view } from './desk';
import { show } from './match';
import { stageName } from './words';
import { boast, hush } from './speech';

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
  delete game.dataset.boast;
  if (live.world !== world) return; // somebody has left already
  menu.hidden = false;
  go?.();
}
function wait(next: () => void, ticks: number) {
  show('over');
  menu.replaceChildren();
  menu.hidden = true;
  world = live.world;
  then = next;
  left = ticks;
  t = 0;
}
/** First the winner has the word, if he has one and `aloud` lets him; then the two of them; then `next`. */
export function part(next: () => void, aloud: boolean) {
  const ticks = aloud ? boast(live.world.winner as 0 | 1) : 0;
  if (!ticks) return meet(next);
  wait(() => {
    hush();
    view.acclaim(live.world, 0);
    meet(next);
  }, ticks);
  game.dataset.boast = '1';
}
/** Lets them play and calls `next` when they are done; at once if there is nothing to play. */
function meet(next: () => void) {
  const ticks = view.epilogue(live.world);
  if (!ticks) return next();
  wait(next, ticks);
  const w = live.world,
    [a, b] = [w.winner, 1 - w.winner].map((i) => (i && live.guest ? live.guest : stageName(w.f[i].char, w.f[i].form + 1)));
  words.innerHTML = `<small>${a === b ? `${a} і ще раз ${a}` : `${a} і ${b}`}</small><b>${view.playing}</b>`;
  game.dataset.scene = '1';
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
