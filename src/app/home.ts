import { cfg, save, type Mode, type Stage } from './settings';
import { COLOR, KIND, stageName, titleOf } from './words';
import { FORM_POWER } from '../sim/constants';
import { face, sight } from './faces';
import { crowd } from './words';
import { CAST, type CharId } from '../sim/types';
import { BEASTS } from '../cast';
import { $, go, live, menu, sound } from './desk';
import { begin, chapter, fight, free, saved, scene, show, shown, wander } from './match';
import { soundLabel, steps, toggleSound } from './parts';
import { perilLabel, togglePeril } from './hazards';
import { ARENAS } from '../lands';
import { onward } from './trip';
import { help } from './help';
import { beasts } from './lore';
import { tale } from './book';
import '../ui/arcade.css';
import { chaptersOf, open, early } from '../tale';

/** The main menu. */

const radio = (name: keyof typeof cfg, legend: string, o: [string, string][]) =>
  `<fieldset><legend>${legend}</legend>${o.map(([v, t]) => `<label><input type="radio" name="${name}" id="${name}-${v}" value="${v}" ${String(cfg[name]) === v ? 'checked' : ''}>${t}</label>`).join('')}</fieldset>`;
/** Whose portrait the roster chooses now. */
let side: 'me' | 'foe' = 'me';
const both = () => cfg.mode === 'cpu' || cfg.mode === 'duo';
/** The stage a side is shown in: only free fights let one choose it. */
const grown = (w: 'me' | 'foe'): Stage => (free() ? cfg.stage[w] : 1);
const plate = (who: 'me' | 'foe') => {
  const c = cfg[who],
    s = grown(who),
    [quick, strong, tough] = (s ? BEASTS[c] : BEASTS[c].cub).stats,
    stats = [quick * 10, Math.min(100, (strong * (FORM_POWER[s - 1] ?? 100)) / 10), tough * 10];
  return `<button type="button" class="plate ${who}" id="side-${who}" aria-pressed="${side === who}" style="--c:${COLOR[c]}"><small>${who === 'me' ? 'Гравець 1' : cfg.mode === 'duo' ? 'Гравець 2' : 'Суперник'}</small><b${stageName(c, s).length > 8 ? ' class="long"' : ''}>${stageName(c, s)}</b><span>${s > 1 ? KIND[s] : titleOf(c, s)}</span><span class="stats">${['Швидкість', 'Сила', 'Міцність'].map((n, i) => `<span>${n}</span><u><i style="width:${stats[i]}%"></i></u>`).join('')}</span></button>`;
};
const STAGES = [0, 1, 2, 3] as const;
/** Name of a tile; the fighter itself is the plain one. */
const tile = (w: 'me' | 'foe', c: CharId, s: Stage) => `${w}-${c}${s === 1 ? '' : `-${s}`}`;
/** The wall of portraits: a column for every beast, a row for every stage of its growth. Each can be the first fighter, the second one, or both at once. */
const roster = () =>
  `<div class="wall"><h2>Обери бійця</h2><div class="roster${crowd ? ' crowd' : ''}" role="group" aria-label="Вибір бійця і стадії">${CAST.flatMap(
    (c) =>
      STAGES.map((s) => {
        const name = stageName(c, s),
          on = (w: 'me' | 'foe') => cfg[w] === c && grown(w) === s;
        return `<div class="tile s${s}" style="--c:${COLOR[c]}">${face(c, s)}<b${name.length > 14 ? ' class="long"' : ''}>${name.split(' ').at(-1)}</b>${(['me', 'foe'] as const).map((w) => `<label class="${w}"><input type="radio" name="${w}" id="${tile(w, c, s)}" value="${c}:${s}" ${on(w) ? 'checked' : ''} aria-label="${w === 'me' ? 'Твій боєць' : 'Суперник'}: ${name}, ${KIND[s].toLowerCase()}"><em aria-hidden="true">${w === 'me' ? 1 : 2}</em></label>`).join('')}${s === 1 && cfg.done.includes(`${c}/road`) ? '<small aria-hidden="true">★</small><span class="sr">шлях пройдено</span>' : ''}</div>`;
      }),
  ).join('')}</div></div>`;
const places = () =>
  `<fieldset class="places${shown().length > 8 ? ' crowd' : ''}"><legend>Арена</legend>${[...shown(), 'random' as const].map((p) => `<label${p === 'random' ? ' class="any"' : ` style="${sight(p)}"`}><input type="radio" name="place" id="place-${p}" value="${p}" ${cfg.place === p ? 'checked' : ''}><span>${p === 'random' ? 'Будь-яка' : ARENAS[p].name}</span></label>`).join('')}</fieldset>`;
/** Keeps the chosen ones in sight when the lists are long. */
const reveal = () => {
  for (const e of menu.querySelectorAll<HTMLElement>('.places.crowd input:checked,.roster.crowd input:checked')) {
    const t = e.closest<HTMLElement>('.tile') ?? e.closest('label')!,
      box = t.parentElement!;
    box.scrollLeft += t.getBoundingClientRect().left - box.getBoundingClientRect().left - (box.clientWidth - t.offsetWidth) / 2;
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
  )}<button class="btn go" id="go">${goLabel()}</button><div class="row"><button class="btn" id="back">Назад</button><button class="btn" id="dex">Звірі</button><button class="btn" id="tale">Історія</button><button class="btn" id="how">Керування</button><button class="btn" id="snd">${soundLabel()}</button><button class="btn" id="haz">${perilLabel()}</button></div></div></div>`;
  choose(both() ? side : 'me');
  reveal();
  menu.dataset.mode = cfg.mode;
  shownPage();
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
  $('#tale').onclick = () => tale();
  $('#back').onclick = () => {
    sound.ui();
    void go.doors();
  };
  $('#dex').onclick = () => {
    sound.ui();
    beasts(cfg.me);
  };
  $('#snd').onclick = toggleSound;
  $('#haz').onclick = togglePeril;
  if (matchMedia('(pointer:fine)').matches) $('#go').focus({ preventScroll: true });
}
const DEEP = 'Звичайні правила внизу не діють: слухай Вихлуну.';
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
  return (cfg.done.length || early.size) && all.length > 1
    ? `<div class="pages">${all.map((c, i) => `<button type="button" class="btn" data-chapter="${c.id}" aria-pressed="${c === now}" ${open(cfg.me, c, cfg.done) ? '' : 'disabled'} title="${open(cfg.me, c, cfg.done) ? c.name : (c.hint ?? '')}">${c === now ? `${i + 1}. ${c.name}` : `<span class="sr">${c.name}</span><span aria-hidden="true">${i + 1}</span>`}</button>`).join('')}</div>`
    : '';
};
const about = () =>
  `${cfg.mode === 'road' ? `${pages()}<h3>${chapter().trials[saved()?.at ?? 0].title}</h3>${steps(saved()?.at ?? 0)}` : cfg.mode === 'waves' ? `<h3>Рекорд: ${cfg.record}</h3>` : cfg.mode === 'train' ? '<h3>Уроки</h3>' : ''}<p>${cfg.mode === 'road' && chapter().trials[0].boss ? DEEP : ABOUT[cfg.mode]}</p>`;
/** The open chapter is the one whose name is written out: with many chapters it must not hide beyond the edge of its row. */
const shownPage = () => menu.querySelector('.pages [aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
const retell = () => {
  $('#about').innerHTML = about();
  shownPage();
};
const goLabel = () =>
  saved() ? `${cfg.mode === 'road' ? 'Випробування' : 'Хвиля'} ${saved()!.at + 1}` : cfg.mode === 'road' ? 'У дорогу!' : 'До бою!';
export function listen() {
  menu.addEventListener('focusin', (e) => {
    const t = e.target as HTMLInputElement;
    if ((t.name === 'me' || t.name === 'foe') && t.name !== side) choose(t.name);
  });
  // A finger or a mouse picks the fighter and goes straight on to the foe; the arrow keys stay where they are.
  let touched = false;
  menu.addEventListener('pointerdown', (e) => (touched = !!(e.target as HTMLElement).closest('.tile')));
  menu.addEventListener('keydown', (e) => {
    touched = false;
    const t = e.target as HTMLInputElement,
      way = ({ ArrowLeft: -4, ArrowRight: 4, ArrowUp: -1, ArrowDown: 1 } as Record<string, number>)[e.key];
    if (!way || (t.name !== 'me' && t.name !== 'foe')) return;
    e.preventDefault();
    const all = [...menu.querySelectorAll<HTMLInputElement>(`[name=${t.name}]`)],
      i = all.indexOf(t),
      to = all[i + way];
    if (!to?.checkVisibility() || (Math.abs(way) === 1 && i >> 2 !== (i + way) >> 2)) return;
    to.click();
  });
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
    retell();
    $('#go').textContent = goLabel();
    $(`[data-chapter="${id}"]`).focus();
    wander(scene());
  });
  menu.addEventListener('change', (e) => {
    const t = e.target as HTMLInputElement;
    sound.unlock();
    sound.ui();
    if (!(t.name in cfg)) return;
    const before = grown('me') + grown('foe');
    if (t.name === 'me' || t.name === 'foe') {
      const [c, n] = t.value.split(':');
      cfg[t.name] = c as CharId;
      if (free()) cfg.stage[t.name] = Number(n) as Stage;
    } else Object.assign(cfg, { [t.name]: t.name === 'level' ? Number(t.value) : t.value });
    save();
    if (t.name === 'mode') {
      live.row = [0, 0];
      side = 'me';
      home();
      $(`#${t.id}`).focus({ preventScroll: true });
      if (grown('me') + grown('foe') !== before) return void begin(true);
    }
    if (t.name === 'level') {
      retell();
      $('#go').textContent = goLabel();
    }
    if (t.name === 'mode' || t.name === 'place') wander(scene());
    if (t.name === 'me' || t.name === 'foe') {
      const on = touched && both() && t.name === 'me';
      if (on) side = 'foe';
      home();
      $(on ? '#' + tile('foe', cfg.foe, grown('foe')) : '#' + t.id).focus({ preventScroll: true });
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
