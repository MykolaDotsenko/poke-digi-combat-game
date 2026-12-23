import { cfg, save, type Mode } from './settings';
import { COLOR, NAME, TITLE } from './words';
import { face, sight } from './faces';
import { crowd } from './words';
import { CAST } from '../sim/types';
import { BEASTS } from '../cast';
import { $, live, menu, sound } from './desk';
import { begin, chapter, fight, saved, scene, show, wander } from './match';
import { soundLabel, steps, toggleSound } from './parts';
import { perilLabel, togglePeril } from './hazards';
import { ARENAS, PLACES } from '../lands';
import { onward } from './trip';
import { help } from './help';
import { beasts, tale } from './lore';
import '../ui/arcade.css';
import { chaptersOf, open } from '../tale';

/** The main menu. */

const radio = (name: keyof typeof cfg, legend: string, o: [string, string][]) =>
  `<fieldset><legend>${legend}</legend>${o.map(([v, t]) => `<label><input type="radio" name="${name}" id="${name}-${v}" value="${v}" ${String(cfg[name]) === v ? 'checked' : ''}>${t}</label>`).join('')}</fieldset>`;
/** Whose portrait the roster chooses now. */
let side: 'me' | 'foe' = 'me';
const both = () => cfg.mode === 'cpu' || cfg.mode === 'duo';
const plate = (who: 'me' | 'foe') => {
  const c = cfg[who];
  return `<button type="button" class="plate ${who}" id="side-${who}" aria-pressed="${side === who}" style="--c:${COLOR[c]}"><small>${who === 'me' ? 'Гравець 1' : cfg.mode === 'duo' ? 'Гравець 2' : 'Суперник'}</small><b>${NAME[c]}</b><span>${TITLE[c]}</span><span class="stats">${['Швидкість', 'Сила', 'Міцність'].map((n, i) => `<span>${n}</span><u><i style="width:${BEASTS[c].stats[i] * 10}%"></i></u>`).join('')}</span></button>`;
};
/** One roster for both: every portrait can be the first fighter, the second one, or both at once. */
const roster = () =>
  `<div class="roster${crowd ? ' crowd' : ''}" role="group" aria-label="Вибір бійця">${CAST.map(
    (c) =>
      `<div class="tile" style="--c:${COLOR[c]}">${face(c)}<b>${NAME[c]}</b>${(['me', 'foe'] as const).map((w) => `<label class="${w}"><input type="radio" name="${w}" id="${w}-${c}" value="${c}" ${cfg[w] === c ? 'checked' : ''} aria-label="${w === 'me' ? 'Твій боєць' : 'Суперник'}: ${NAME[c]}"><em aria-hidden="true">${w === 'me' ? 1 : 2}</em></label>`).join('')}${cfg.done.includes(`${c}/road`) ? '<small title="Шлях пройдено">★<span class="sr">шлях пройдено</span></small>' : ''}</div>`,
  ).join('')}</div>`;
const places = () =>
  `<fieldset class="places${PLACES.length > 8 ? ' crowd' : ''}"><legend>Арена</legend>${[...PLACES, 'random' as const].map((p) => `<label${p === 'random' ? ' class="any"' : ` style="${sight(p)}"`}><input type="radio" name="place" id="place-${p}" value="${p}" ${cfg.place === p ? 'checked' : ''}><span>${p === 'random' ? 'Будь-яка' : ARENAS[p].name}</span></label>`).join('')}</fieldset>`;
/** Keeps the chosen ones in sight when the lists are long. */
const reveal = () => {
  for (const e of menu.querySelectorAll<HTMLElement>('.places.crowd input:checked,.roster.crowd input:checked')) {
    const t = e.closest<HTMLElement>('.tile') ?? e.closest('label')!,
      box = t.parentElement!;
    box.scrollTop += t.getBoundingClientRect().top - box.getBoundingClientRect().top - (box.clientHeight - t.offsetHeight) / 2;
  }
};
/** Points the roster at one of the two sides. */
function choose(w: 'me' | 'foe') {
  side = menu.dataset.side = w;
  for (const k of ['me', 'foe']) $(`#side-${k}`).setAttribute('aria-pressed', String(k === w));
}
export function home() {
  show('menu');
  menu.className = 'panel pick';
  menu.innerHTML = `<header><h1>Ікла Розлому</h1>${radio('mode', 'Режим', [
    ['road', 'Шлях'],
    ['waves', 'Виживання'],
    ['cpu', 'Бій'],
    ['duo', 'Удвох'],
    ['train', 'Тренування'],
  ])}</header><div class="plates">${plate('me')}${plate('foe')}</div>
  <div class="base"><div class="wing">${places()}<div class="about" id="about">${about()}</div></div>${roster()}<div class="wing">${radio(
    'level',
    'Складність',
    [
      ['0', 'Легка'],
      ['1', 'Середня'],
      ['2', 'Важка'],
    ],
  )}<button class="btn go" id="go">${goLabel()}</button><div class="row"><button class="btn" id="dex">Звірі</button><button class="btn" id="tale">Історія</button><button class="btn" id="how">Керування</button><button class="btn" id="snd">${soundLabel()}</button><button class="btn" id="haz">${perilLabel()}</button></div></div></div>`;
  choose(both() ? side : 'me');
  reveal();
  menu.dataset.mode = cfg.mode;
  $('#go').onclick = async () => {
    sound.unlock();
    sound.ui(true);
    const old = saved();
    if (cfg.mode === 'road' || cfg.mode === 'waves') {
      live.trip = old
        ? { kind: old.kind, chapter: old.chapter, at: old.at, picks: [...old.picks], hp: old.hp, falls: old.falls }
        : { kind: cfg.mode, chapter: chapter().id, at: 0, picks: [] };
      return onward();
    }
    await fight();
  };
  $('#how').onclick = () => help(home);
  $('#tale').onclick = tale;
  $('#dex').onclick = () => {
    sound.ui();
    beasts(cfg.me);
  };
  $('#snd').onclick = toggleSound;
  $('#haz').onclick = togglePeril;
  if (matchMedia('(pointer:fine)').matches) $('#go').focus({ preventScroll: true });
}
const ABOUT: Record<Mode, string> = {
  road: 'Випробування й бос наприкінці. Після кожної перемоги Ядро дає дар.',
  waves: 'Хвилі без кінця, одне здоров’я на всіх. Скільки витримаєш?',
  cpu: 'Один матч проти комп’ютера.',
  duo: 'Двоє гравців за однією клавіатурою або з геймпадами.',
  train: 'Сімнадцять коротких уроків, далі вільне тренування.',
};
/** Chapters of the chosen beast, as soon as there is more than one to choose from. */
const pages = () => {
  const all = chaptersOf(cfg.me),
    now = chapter();
  return cfg.done.length && all.length > 1
    ? `<div class="pages">${all.map((c, i) => `<button type="button" class="btn" data-chapter="${c.id}" aria-pressed="${c === now}" ${open(cfg.me, c, cfg.done) ? '' : 'disabled'} title="${open(cfg.me, c, cfg.done) ? c.name : (c.hint ?? '')}">${c === now ? `${i + 1}. ${c.name}` : `<span class="sr">${c.name}</span><span aria-hidden="true">${i + 1}</span>`}</button>`).join('')}</div>`
    : '';
};
const about = () =>
  `${cfg.mode === 'road' ? `${pages()}<h3>${chapter().trials[saved()?.at ?? 0].title}</h3>${steps(saved()?.at ?? 0)}` : cfg.mode === 'waves' ? `<h3>Рекорд: ${cfg.record}</h3>` : cfg.mode === 'train' ? '<h3>Уроки</h3>' : ''}<p>${ABOUT[cfg.mode]}</p>`;
const goLabel = () =>
  saved() ? `Далі: ${cfg.mode === 'road' ? 'випробування' : 'хвиля'} ${saved()!.at + 1}` : cfg.mode === 'road' ? 'У дорогу!' : 'До бою!';
export function listen() {
  menu.addEventListener('focusin', (e) => {
    const t = e.target as HTMLInputElement;
    if ((t.name === 'me' || t.name === 'foe') && t.name !== side) choose(t.name);
  });
  // A finger or a mouse picks the fighter and goes straight on to the foe; the arrow keys stay where they are.
  let touched = false;
  menu.addEventListener('pointerdown', (e) => (touched = !!(e.target as HTMLElement).closest('.tile')));
  menu.addEventListener('keydown', () => (touched = false));
  menu.addEventListener('click', (e) => {
    const who = (e.target as HTMLElement).closest<HTMLElement>('.plate')?.id.slice(5) as 'me' | 'foe' | undefined;
    if (who) {
      sound.ui();
      if (both()) choose(who);
      return;
    }
    const id = (e.target as HTMLElement).closest<HTMLElement>('[data-chapter]')?.dataset.chapter;
    if (!id) return;
    cfg.chapter = { ...cfg.chapter, [cfg.me]: id };
    save();
    sound.ui();
    $('#about').innerHTML = about();
    $('#go').textContent = goLabel();
    $(`[data-chapter="${id}"]`).focus();
    wander(scene());
  });
  menu.addEventListener('change', (e) => {
    const t = e.target as HTMLInputElement;
    sound.unlock();
    sound.ui();
    if (!(t.name in cfg)) return;
    Object.assign(cfg, { [t.name]: t.name === 'level' ? Number(t.value) : t.value });
    save();
    if (t.name === 'mode' || t.name === 'level') {
      $('#about').innerHTML = about();
      $('#go').textContent = goLabel();
      menu.dataset.mode = cfg.mode;
      $('#side-foe small').textContent = cfg.mode === 'duo' ? 'Гравець 2' : 'Суперник';
      choose('me');
    }
    if (t.name === 'mode' || t.name === 'place') wander(scene());
    if (t.name === 'me' || t.name === 'foe') {
      const on = touched && both() && t.name === 'me';
      if (on) side = 'foe';
      home();
      $(on ? `#foe-${cfg.foe}` : '#' + t.id).focus({ preventScroll: true });
      void begin(true);
    }
  });
}
/** Back to the menu from wherever we are: the journey can be taken up again later. */
export async function toHome() {
  live.trip = null;
  sound.pause(false);
  home();
  await begin(true);
}
