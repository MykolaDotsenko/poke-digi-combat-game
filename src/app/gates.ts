import ring from '../assets/doors/ring.webp';
import road from '../assets/doors/road.webp';
import wood from '../assets/doors/wood.webp';
import span from '../assets/doors/bridge.webp';
import roots from '../assets/doors/nava.webp';
import crown from '../assets/doors/vyrii.webp';
import type { Script } from '../tale/quest';
import { $, live, menu, sound } from './desk';
import { cfg } from './settings';
import { show } from './match';
import { NAME } from './words';
import { soundLabel, toggleSound } from './parts';
import { first } from './film';
import { home } from './home';
import { jukebox } from './jukebox';
import { SCRIPTS, setOut } from './outing';
import '../ui/gates.css';

/** The main page: two doors. Behind one they fight, behind the other they walk. */

const PICTURES: Record<string, string> = { meadows: road, forest: wood, bridge: span, nava: roots, vyrii: crown };
/** How far he has come in a chapter: `null` = has not set out yet, or has come back to begin anew. */
const halfway = (s: Script) => {
  const old = cfg.quest[s.level.id];
  return old && old.baba >= 0 && !old.done.includes(s.level.boss) ? old : null;
};
const whole = (s: Script) => !!cfg.quest[s.level.id]?.whole;
const door = (id: string, picture: string, name: string, small: string, about: string) =>
  `<button type="button" class="door" id="${id}" style="background-image:url('${picture}')"><small>${small}</small><b>${name}</b><span>${about}</span></button>`;
/** Where he waits, or what waits for him. */
const news = (s: Script) => {
  const old = halfway(s),
    name = NAME[s.level.hero];
  if (old) return `${name} чекає біля ${s.shelter ?? 'баби'} ${old.baba + 1} з ${s.level.babas.length}`;
  const ways = s.choice?.ways.length,
    seen = cfg.quest[s.level.id]?.ends?.length;
  return `За кого: ${name}${ways && seen ? `. Фіналів: ${seen} з ${ways}` : ''}`;
};
/** The chapter one would open now: where he has stopped, or the first one he has not finished. */
const current = () => SCRIPTS.find(halfway) ?? SCRIPTS.find((s) => !whole(s)) ?? SCRIPTS[0];

export function gates() {
  const now = current();
  show('menu');
  menu.className = 'panel gates';
  menu.innerHTML = `<h1>Ікла Розлому</h1><div class="doors">${door('ring', ring, 'Файтинг', 'Арена', 'Бій один на один, удвох, шляхи бійців і виживання')}${door(
    'way',
    road,
    'Пригода',
    `Розділ ${now.n} з ${SCRIPTS.length}`,
    `${now.name}. ${news(now)}`,
  )}</div><div class="row"><button class="btn" id="mus">Музика</button><button class="btn" id="snd">${soundLabel()}</button></div>`;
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
  $('#mus').onclick = () => {
    sound.unlock();
    sound.ui();
    jukebox(gates);
  };
  $('#snd').onclick = toggleSound;
  greet();
}
/** Behind the second door: the chapters, each with its own country. */
export function chapters() {
  show('menu');
  menu.className = 'panel gates chapters';
  menu.innerHTML = `<h1>Пригода</h1><div class="doors" style="--n:${SCRIPTS.length}">${SCRIPTS.map((s, i) =>
    door(`ch${i}`, PICTURES[s.level.id], s.name, `Розділ ${s.n}${whole(s) ? ' ★' : ''}`, news(s)),
  ).join('')}</div><div class="row"><button class="btn" id="back">Назад</button>${SCRIPTS.map((s, i) =>
    halfway(s) ? `<button class="btn" id="anew${i}">Розділ ${s.n} спочатку</button>` : '',
  ).join('')}</div>`;
  const out = (s: Script, fresh: boolean) => () => {
    sound.ui(true);
    void setOut(s, fresh);
  };
  SCRIPTS.forEach((s, i) => {
    $(`#ch${i}`).onclick = out(s, !halfway(s));
    if (halfway(s)) $(`#anew${i}`).onclick = out(s, true);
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
/** Escape leads from the choice of fighters back to the doors; the arrows walk between the doors. */
export function hinges() {
  addEventListener('keydown', (e) => {
    if (live.screen !== 'menu' || menu.inert || e.defaultPrevented) return;
    if (e.key === 'Escape' && (menu.classList.contains('pick') || menu.classList.contains('chapters'))) {
      sound.ui();
      return gates();
    }
    if (!menu.classList.contains('gates') || !/^Arrow/.test(e.key)) return;
    const all = [...menu.querySelectorAll<HTMLElement>('button')],
      i = all.indexOf(document.activeElement as HTMLElement);
    e.preventDefault();
    all[(i + (/Right|Down/.test(e.key) ? 1 : -1) + all.length) % all.length].focus();
  });
}
