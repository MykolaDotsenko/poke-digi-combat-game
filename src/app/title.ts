import { $, input, live, menu, opt, sound } from './desk';
import { begin } from './match';
import { first, newcomer, screen } from './film';
import { Ai } from '../sim/ai';
import { CHARS } from '../sim/chars';

/** The first page: the name of the game, two beasts sparring behind it, and a wish to be touched. */

const box = $<HTMLButtonElement>('#title');
/** Left alone for this long, the choice of fighters gives way to the title again. */
const LONELY = 75_000;
let sparring = false,
  touched = performance.now();
export const titled = () => !box.hidden;

export function title() {
  box.hidden = false;
  menu.inert = true;
  opt.menu = false;
  box.focus({ preventScroll: true });
}
function leave() {
  if (box.hidden) return;
  box.hidden = true;
  menu.inert = false;
  touched = performance.now();
  if (live.screen !== 'menu') return;
  sound.unlock();
  sound.ui(true);
  if (newcomer()) {
    sparring = false;
    return screen(first);
  }
  opt.menu = true;
  if (matchMedia('(pointer:fine)').matches) $('#go').focus({ preventScroll: true });
  if (sparring) void begin(true);
  sparring = false;
}
/** Every tick of the menu: the show goes on, nobody ever falls. */
export function parade() {
  if (live.screen !== 'menu' || opt.dex) return;
  if (!box.hidden) {
    if (!sparring && live.world.tick > 90) {
      sparring = true;
      const seed = Math.floor(Math.random() * 1e9);
      live.ai = [new Ai(0, 1, seed), new Ai(1, 1, seed + 1)];
    }
    for (const f of live.world.f) f.hp = CHARS[f.char].hp;
  } else if (performance.now() - touched > LONELY && menu.classList.contains('pick') && !document.hidden) title();
}
export function door() {
  const wake = () => (touched = performance.now());
  addEventListener('pointerdown', wake);
  addEventListener('pointermove', wake);
  addEventListener('change', wake);
  addEventListener(
    'keydown',
    (e) => {
      wake();
      if (box.hidden || e.ctrlKey || e.metaKey || e.altKey || e.key === 'Tab') return;
      e.preventDefault();
      e.stopImmediatePropagation();
      input.clear();
      leave();
    },
    true,
  );
  box.onclick = leave;
}
/** The gamepad opens the door too. */
export const knock = () => {
  touched = performance.now();
  if (box.hidden) return false;
  leave();
  return true;
};
