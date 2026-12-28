import { ARENAS, type Place } from '../lands';
import { $, go, menu, sound } from './desk';
import { carve } from './busts';
import { sight } from './faces';
import { ground, perilLabel, togglePeril } from './hazards';
import { begin, fight, scene, show, shown, stages, wander } from './match';
import { frame, levels } from './parts';
import { cfg } from './settings';
import '../ui/arenas.css';

/** Where to fight: a page of its own. The arena itself is the picture, the cards below lead from one to the next. */

/** What one sees there, and what to beware of. */
const LOOK: Record<Place, string> = {
  temple: 'Крилаті варти й чаші вогню над хмарами',
  meadow: 'Старе коло каменів, вежі тримають грозу',
  underice: 'Дно під кригою, де світяться дзвони',
  forge: 'Обсидіан і лава, гора не спить',
  mere: 'Замерзле озеро серед кришталю',
  rift: 'Острови над тріщиною між світами',
  steppe: 'Кам’яна баба, маки й довгий вітер',
  forest: 'Дерева ходять, коли ніхто не дивиться',
  bridge: 'Калинові дошки над вогненною рікою',
  nava: 'Ліхтарі з жолудів і коріння Дуба',
  vyrii: 'Золотий сад, куди відлітають птахи',
  lukomore: 'Тин, вітрило й тихий берег першого моря',
  mezha: 'Перше море, борозна сяє за Дубом',
  heart: 'Печера, де сходяться всі дроти',
  kapyshche: 'Ідоли під місячним серпом',
};
const PERIL = { forge: 'Пастка: краї вибухають', rift: 'Пастка: розряд по краях', mere: 'Пастка: слизька крига' };
/** Is this page open? Then a new place changes only the picture and its caption. */
export const choosing = () => {
  if (!menu.classList.contains('field')) return false;
  caption();
  if (cfg.place !== at) {
    at = cfg.place;
    wander(scene());
  }
  return true;
};
let at: typeof cfg.place = 'random';
function caption() {
  const p = cfg.place,
    danger = p !== 'random' && ground(p);
  $('#land').innerHTML =
    p === 'random'
      ? '<b>Навмання</b><span>Щоразу інша арена</span>'
      : `<b>${ARENAS[p].name}</b><span>${LOOK[p]}</span>${danger ? `<em>${PERIL[danger]}</em>` : ''}`;
}
const card = (p: Place | 'random') =>
  `<label${p === 'random' ? ' class="any"' : ` style="${sight(p)}"`}><input type="radio" name="place" id="place-${p}" value="${p}" ${cfg.place === p ? 'checked' : ''}>${p === 'random' ? '<i aria-hidden="true">?</i>' : ''}<span>${p === 'random' ? 'Навмання' : ARENAS[p].name}</span></label>`;
export function arenas() {
  const all = [...shown(), 'random' as const];
  if (!all.includes(cfg.place)) cfg.place = all[0];
  at = cfg.place;
  show('menu');
  void carve(cfg.me, stages()[0]);
  void carve(cfg.foe, stages()[1]);
  menu.className = 'panel pick field';
  menu.dataset.mode = cfg.mode;
  menu.innerHTML = `<header><h1>Обери арену</h1></header><div class="plates"><p class="land" id="land" aria-live="polite"></p><i id="stand"></i></div>
  <fieldset class="places" style="--wide:${Math.ceil(all.length / 2)};--rest:${1 + (all.length % 2)}"><legend class="sr">Арена</legend>${all.map(card).join('')}</fieldset>
  <nav class="bar"><button class="btn" id="back">Назад</button>${cfg.mode === 'cpu' ? levels() : ''}<button class="btn go" id="go">До бою!</button>${cfg.mode === 'train' ? '' : `<button class="btn" id="haz">${perilLabel()}</button>`}</nav>`;
  caption();
  frame('#stand');
  $('#go').onclick = () => {
    sound.unlock();
    sound.ui(true);
    void fight();
  };
  $('#back').onclick = () => {
    sound.ui();
    go.home();
  };
  if (cfg.mode !== 'train')
    $('#haz').onclick = (e) => {
      togglePeril(e);
      caption();
    };
  if (matchMedia('(pointer:fine)').matches) $('#go').focus({ preventScroll: true });
}
/** From the page after a match: the same two, another place. */
export async function elsewhere() {
  sound.pause(false);
  arenas();
  await begin(true);
}
