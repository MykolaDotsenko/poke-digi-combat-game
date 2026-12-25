import { $, game, live, opt, view } from './desk';
import { stageName } from './words';

/** When the two behind the menu play a scene and the player only watches, the menu steps aside. The first touch brings it back. */

/** Nothing touched for this long, ms: now they may begin. */
const CALM = 7000;
const words = $('#scene');
let shown = '';
/** Is the menu out of the way? Then a key or a button only calls it back. */
export const watching = () => shown !== '';

/** Every frame: `still` = how long nobody has touched anything, ms. */
export function playlet(still: number) {
  opt.quiet = live.screen === 'menu' && opt.menu && !opt.dex && still > CALM && !document.hidden;
  const now = opt.quiet && view.playing ? view.playing : '';
  if (now === shown) return;
  shown = now;
  if (!now) return void delete game.dataset.scene;
  const [a, b] = live.world.f.map((f) => stageName(f.char, f.form + 1));
  words.innerHTML = `<small>${a === b ? `${a} і ще раз ${a}` : `${a} і ${b}`}</small><b>${now}</b>`;
  game.dataset.scene = '1';
}
