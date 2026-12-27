import { $, input, live, menu, opt, sound } from './desk';
import { begin } from './match';
import { cfg, save } from './settings';
import { playlet, watching } from './playlet';
import { hasten } from './parting';
import { legend, newcomer, screen, unheard } from './film';
import { gates, greet } from './gates';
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
  const over = () => {
    touched = performance.now(); // whoever has just watched the film is still here
    gates();
    void begin(true);
  };
  const fresh = newcomer();
  if (unheard()) {
    sparring = false;
    return legend((cut) => {
      if (fresh && !cut) return screen(over);
      if (fresh) cfg.told = true;
      save();
      over();
    });
  }
  if (fresh) {
    sparring = false;
    return screen(over);
  }
  opt.menu = true;
  greet();
  if (sparring) void begin(true);
  sparring = false;
}
/** Every frame: is the player only watching? */
export const calm = () => playlet(box.hidden ? performance.now() - touched : 0);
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
  } else if (performance.now() - touched > LONELY && /\b(pick|gates)\b/.test(menu.className) && !document.hidden) title();
}
export function door() {
  const wake = () => (touched = performance.now());
  // The touch that calls the menu back must not press whatever comes back under the finger.
  let deaf = false;
  addEventListener('pointerdown', () => ((deaf = watching() || hasten()), wake()), true);
  addEventListener(
    'click',
    (e) => {
      if (!deaf) return;
      deaf = false;
      e.preventDefault();
      e.stopImmediatePropagation();
    },
    true,
  );
  addEventListener('pointermove', wake);
  addEventListener('change', wake);
  addEventListener(
    'keydown',
    (e) => {
      wake();
      if (!e.ctrlKey && !e.metaKey && !e.altKey && hasten()) {
        e.preventDefault();
        e.stopImmediatePropagation();
        return input.clear();
      }
      // the first key only calls the menu back
      if (watching() && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        e.stopImmediatePropagation();
        input.clear();
        return calm();
      }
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
  if (hasten()) return true;
  if (watching()) {
    calm();
    return true;
  }
  if (box.hidden) return false;
  leave();
  return true;
};
