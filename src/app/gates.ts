import ring from '../assets/doors/ring.webp';
import road from '../assets/doors/road.webp';
import wood from '../assets/doors/wood.webp';
import span from '../assets/doors/bridge.webp';
import roots from '../assets/doors/nava.webp';
import crown from '../assets/doors/vyrii.webp';
import shore from '../assets/doors/lukomore.webp';
import { HEROES } from '../quest';
import type { Script } from '../tale/quest';
import { SCRIPTS } from '../tale/quest/book';
import { season } from '../tale/year';
import { $, live, menu, sound } from './desk';
import { cfg } from './settings';
import { show } from './match';
import { NAME } from './words';
import { soundLabel, toggleSound } from './parts';
import { first } from './film';
import { tale } from './book';
import { home } from './home';
import { jukebox } from './jukebox';
import { halfway, heroes, whole } from './heroes';
import '../ui/weave.css';
import '../ui/gates.css';

/** The main page: two doors. Behind one they fight, behind the other they walk. */

const PICTURES: Record<string, string> = { meadows: road, forest: wood, bridge: span, nava: roots, vyrii: crown, lukomore: shore };
const door = (id: string, picture: string, name: string, small: string, about: string) =>
  `<button type="button" class="door" id="${id}" style="background-image:url('${picture}')"><small>${small}</small><b>${name}</b><span>${about}</span></button>`;
/** The one who went out last, and then all the others. */
const party = () => [...new Set([cfg.hero, ...HEROES])];
const waits = (s: Script) => party().find((c) => halfway(s, c));
const walked = (s: Script) => HEROES.filter((c) => whole(s, c));
/** Who waits there, or who has come home from there. */
const news = (s: Script) => {
  const c = waits(s),
    done = walked(s);
  if (c) return `${NAME[c]} чекає біля ${s.shelter ?? 'баби'} ${halfway(s, c)!.baba + 1} з ${s.level.babas.length}`;
  return done.length ? `Пройшли: ${done.length} з ${HEROES.length}` : 'Обери, хто піде';
};
/** The mission one would open now: where somebody has stopped, or the first one nobody has finished. */
const current = () => SCRIPTS.find(waits) ?? SCRIPTS.find((s) => !walked(s).length) ?? SCRIPTS[0];

export function gates() {
  const now = current(),
    today = season();
  show('menu');
  menu.className = 'panel gates';
  menu.innerHTML = `<h1>Ікла Розлому</h1><p class="today"><b>${today.name}.</b> ${today.about}</p><div class="doors">${door('ring', ring, 'Файтинг', 'Арена', 'Бій один на один, удвох, шляхи бійців і виживання')}${door(
    'way',
    road,
    'Пригода',
    `Місія ${now.n} з ${SCRIPTS.length}`,
    `${now.name}. ${news(now)}`,
  )}</div><div class="row"><button class="btn" id="oak">Легенда</button><button class="btn" id="mus">Музика</button><button class="btn" id="snd">${soundLabel()}</button></div>`;
  $('#ring').onclick = () => {
    sound.unlock();
    sound.ui(true);
    // whoever has never fought says first who goes out
    if (!cfg.fights && !cfg.done.length && !cfg.trip) first();
    else home();
  };
  $('#way').onclick = () => {
    sound.unlock();
    sound.ui(true);
    chapters();
  };
  $('#oak').onclick = () => {
    sound.unlock();
    sound.ui();
    tale(gates);
  };
  $('#mus').onclick = () => {
    sound.unlock();
    sound.ui();
    jukebox(gates);
  };
  $('#snd').onclick = toggleSound;
  greet();
}
/** Behind the second door: the missions, each with its own country. */
export function chapters() {
  show('menu');
  menu.className = 'panel gates chapters';
  menu.innerHTML = `<h1>Пригода</h1><div class="doors">${SCRIPTS.map((s, i) =>
    door(`ch${i}`, PICTURES[s.level.id], s.name, `Місія ${s.n}${walked(s).length ? ' ★' : ''}`, news(s)),
  ).join('')}</div><div class="row"><button class="btn" id="back">Назад</button></div>`;
  SCRIPTS.forEach((_, i) => {
    $(`#ch${i}`).onclick = () => {
      sound.ui(true);
      heroes(i, chapters);
    };
  });
  $('#back').onclick = () => {
    sound.ui();
    gates();
  };
  if (matchMedia('(pointer:fine)').matches) $(`#ch${SCRIPTS.indexOf(current())}`).focus({ preventScroll: true });
}
/** Where the arrow keys begin. */
export const greet = () => {
  if (matchMedia('(pointer:fine)').matches)
    menu.querySelector<HTMLElement>(Object.keys(cfg.quest).length ? '#way' : '#ring, #go')?.focus({ preventScroll: true });
};
/** The button right above (-1) or below (1) this one, if the page has rows. */
const over = (all: HTMLElement[], from: HTMLElement, way: number) => {
  const box = (e: HTMLElement) => {
      const r = e.getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    },
    a = box(from),
    far = (e: HTMLElement) => (box(e).y - a.y) * way * 3 + Math.abs(box(e).x - a.x);
  return all.filter((e) => (box(e).y - a.y) * way > 8).sort((p, q) => far(p) - far(q))[0];
};
/** Escape leads from the arenas to the fighters, and from them back to the doors; the arrows walk between the doors. */
export function hinges() {
  addEventListener('keydown', (e) => {
    if (live.screen !== 'menu' || menu.inert || e.defaultPrevented) return;
    if (e.key === 'Escape' && menu.classList.contains('heroes')) {
      sound.ui();
      return chapters();
    }
    if (e.key === 'Escape' && menu.classList.contains('field')) {
      sound.ui();
      return home();
    }
    if (e.key === 'Escape' && (menu.classList.contains('pick') || menu.classList.contains('chapters'))) {
      sound.ui();
      return gates();
    }
    if (!menu.classList.contains('gates') || !/^Arrow/.test(e.key)) return;
    const all = [...menu.querySelectorAll<HTMLElement>('button')],
      i = all.indexOf(document.activeElement as HTMLElement);
    e.preventDefault();
    const step = /Right|Down/.test(e.key) ? 1 : -1;
    ((/Up|Down/.test(e.key) && i >= 0 && over(all, all[i], step)) || all[(i + step + all.length) % all.length]).focus();
  });
}
