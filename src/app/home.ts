import { cfg, save, type Mode, type Stage } from './settings';
import { COLOR, KIND, NAME, stageName, titleOf } from './words';
import { FORM_POWER } from '../sim/constants';
import { face } from './faces';
import { CAST, type CharId } from '../sim/types';
import { BEASTS } from '../cast';
import { $, go, live, menu, sound } from './desk';
import { begin, chapter, free, saved, scene, show, wander } from './match';
import { frame, levels, radio, soundLabel, steps, toggleSound } from './parts';
import { onward } from './trip';
import { help } from './help';
import { beasts } from './lore';
import { tale } from './book';
import { arrow, nearest } from './steer';
import { arenas, choosing } from './arenas';
import '../ui/arcade.css';
import '../ui/pick.css';
import { chaptersOf, open, early } from '../tale';

/** The choice of fighters: the two themselves in the middle, below them the wall of portraits and the stages of growth.
 * Where they fight is asked on a page of its own, see arenas.ts. */

type Who = 'me' | 'foe';
const WHO = ['me', 'foe'] as const;
/** Whose portrait the wall chooses now. */
let side: Who = 'me';
/** Is there a second one to choose? */
const both = () => cfg.mode === 'cpu' || cfg.mode === 'duo';
/** The stage a side is shown in: only free fights let one choose it. */
const grown = (w: Who): Stage => (free() ? cfg.stage[w] : 1);
const ROLE = (w: Who) => (w === 'me' ? 'Гравець 1' : cfg.mode === 'duo' ? 'Гравець 2' : 'Суперник');
const plate = (w: Who) => {
  const c = cfg[w],
    s = grown(w),
    { cub, stats: own, great } = BEASTS[c],
    [quick, strong, tough] = s ? own : cub.stats,
    stats = [quick * 10, Math.min(100, (strong * (FORM_POWER[s - 1] ?? 100)) / 10), tough * 10],
    name = stageName(c, s);
  return `<small>${ROLE(w)}</small><b${name.length > 8 ? ` class="long${name.length > 13 ? ' most' : ''}"` : ''}>${name}</b><span class="kind">${s === 1 ? titleOf(c, s) : KIND[s]}</span><span class="stats">${['Швидкість', 'Сила', 'Міцність'].map((n, i) => `<span>${n}</span><u><i style="width:${stats[i]}%"></i></u>`).join('')}</span>${s && great.epic ? `<span class="art"><span>Епічний удар</span>${great.epic.replace('!', '')}</span>` : ''}`;
};
const STAGES = [0, 1, 2, 3] as const;
/** The four stages of growth of a chosen one. */
const growth = (w: Who) =>
  `<legend>${w === 'me' ? 'Твоя стадія' : 'Стадія суперника'}</legend>${STAGES.map((s) => `<label class="s${s}"><input type="radio" name="age-${w}" id="age-${w}-${s}" value="${s}" ${grown(w) === s ? 'checked' : ''} aria-label="${stageName(cfg[w], s)}, ${KIND[s].toLowerCase()}">${face(cfg[w], s)}<b>${['Дитинча', 'Боєць', 'Нано', 'Божество'][s]}</b></label>`).join('')}`;
/** The wall: one portrait for every beast. It can be the first fighter, the second one, or both at once; in the middle stands fate. */
const wall = () => {
  const half = Math.ceil(CAST.length / (CAST.length > 14 ? 3 : 2) / 2);
  return `<div class="wall" style="--half:${half}" role="group" aria-label="Вибір бійця">${CAST.map(
    (c) =>
      `<div class="tile" style="--c:${COLOR[c]}">${face(c, 1)}<b>${NAME[c]}</b>${WHO.map((w) => `<label class="${w}"><input type="radio" name="${w}" id="${w}-${c}" value="${c}" ${cfg[w] === c ? 'checked' : ''} aria-label="${w === 'me' ? 'Твій боєць' : 'Суперник'}: ${NAME[c]}"><em aria-hidden="true">${w === 'me' ? 1 : 2}</em></label>`).join('')}${cfg.done.includes(`${c}/road`) ? '<small aria-hidden="true">★</small><span class="sr">шлях пройдено</span>' : ''}</div>`,
  ).join('')}<button type="button" class="fate" aria-label="Навмання"><span aria-hidden="true">?</span><b>Навмання</b></button></div>`;
};
/** Points the wall at one of the two sides. */
function choose(w: Who) {
  side = menu.dataset.side = w;
  for (const k of WHO) $(`#side-${k}`).setAttribute('aria-pressed', String(k === w));
  $('#pick').textContent = !both()
    ? 'Обери бійця'
    : w === 'me'
      ? 'Обери бійця'
      : cfg.mode === 'duo'
        ? 'Бійця обирає другий'
        : 'Обери суперника';
}
/** Writes anew whatever depends on who has been chosen; the wall itself stays. */
function repaint() {
  for (const w of WHO) {
    $(`#side-${w}`).innerHTML = plate(w);
    $(`#side-${w}`).style.setProperty('--c', COLOR[cfg[w]]);
    if (free()) $(`#grow-${w}`).innerHTML = growth(w);
  }
  retell();
}
export function home() {
  show('menu');
  menu.className = 'panel pick';
  menu.dataset.mode = cfg.mode;
  const sideOf = (w: Who) => `<button type="button" class="plate ${w}" id="side-${w}"></button>`,
    grow = (w: Who) => (free() ? `<fieldset class="growth ${w}" id="grow-${w}"></fieldset>` : '');
  menu.innerHTML = `<header><h1 id="pick"></h1>${radio('mode', 'Режим', [
    ['road', 'Шлях'],
    ['waves', 'Виживання'],
    ['cpu', 'Бій'],
    ['duo', 'Удвох'],
    ['train', 'Тренування'],
  ])}</header><div class="plates" id="stand">${WHO.map(sideOf).join('')}</div>
  <div class="base"><div class="wing">${free() ? grow('me') : '<div class="about" id="about"></div>'}</div>${wall()}<div class="wing">${grow('foe')}${free() || cfg.mode === 'train' ? '' : levels()}</div></div>
  <nav class="bar"><button class="btn" id="back">Назад</button><button class="btn luck" aria-label="Навмання">?</button><button class="btn" id="dex">Звірі</button><button class="btn" id="tale">Історія</button><button class="btn go" id="go"></button><button class="btn" id="how">Керування</button><button class="btn" id="snd">${soundLabel()}</button></nav>`;
  repaint();
  choose(both() ? side : 'me');
  frame('#stand');
  $('#go').onclick = async () => {
    sound.unlock();
    sound.ui(true);
    if (cfg.mode !== 'road' && cfg.mode !== 'waves') return arenas();
    const old = saved();
    live.trip = old
      ? { kind: old.kind, chapter: old.chapter, at: old.at, picks: [...old.picks], hp: old.hp, falls: old.falls }
      : { kind: cfg.mode, chapter: chapter().id, at: 0, picks: [] };
    return onward();
  };
  $('#how').onclick = () => help(home);
  $('#tale').onclick = () => tale();
  $('#back').onclick = () => {
    sound.ui();
    void go.doors();
  };
  $('#dex').onclick = () => {
    sound.ui();
    beasts(cfg[side]);
  };
  $('#snd').onclick = toggleSound;
  for (const b of menu.querySelectorAll<HTMLElement>('.fate,.luck'))
    b.onclick = () => {
      const rest = CAST.filter((c) => c !== cfg[side]);
      $(`#${side}-${rest[Math.floor(Math.random() * rest.length)]}`).click();
    };
  if (matchMedia('(pointer:fine)').matches) $('#go').focus({ preventScroll: true });
}
const DEEP = 'Звичайні правила внизу не діють: слухай Вихлуну.';
const ABOUT: Partial<Record<Mode, string>> = {
  road: 'Випробування й бос наприкінці. Після кожної перемоги Ядро дає дар.',
  waves: 'Хвилі без кінця, одне здоров’я на всіх. Скільки витримаєш?',
  train: 'Вісімнадцять коротких уроків, далі вільне тренування.',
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
  `${cfg.mode === 'road' ? `${pages()}<h3>${chapter().trials[saved()?.at ?? 0].title}</h3>${steps(saved()?.at ?? 0)}` : cfg.mode === 'waves' ? `<h3>Рекорд: ${cfg.record}</h3>` : '<h3>Уроки</h3>'}<p>${cfg.mode === 'road' && chapter().trials[0].boss ? DEEP : ABOUT[cfg.mode]}</p>`;
const goLabel = () =>
  saved()
    ? `${cfg.mode === 'road' ? 'Випробування' : 'Хвиля'} ${saved()!.at + 1}`
    : cfg.mode === 'road'
      ? 'У дорогу!'
      : cfg.mode === 'waves'
        ? 'До бою!'
        : 'Далі: арена';
const retell = () => {
  $('#go').textContent = goLabel();
  if (free()) return;
  $('#about').innerHTML = about();
  // the open chapter is the one whose name is written out: with many of them it must not hide beyond the edge of its row
  menu.querySelector('.pages [aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
};
/** A portrait that has just been taken lights up. */
function flare(t: HTMLElement) {
  t.classList.remove('taken');
  void t.offsetWidth;
  t.classList.add('taken');
}
export function listen() {
  menu.addEventListener('focusin', (e) => {
    const { name } = e.target as HTMLInputElement,
      w = (name ?? '').replace('age-', '') as Who;
    if (WHO.includes(w) && w !== side) choose(w);
  });
  // A finger or a mouse picks the fighter and goes straight on to the foe; the arrow keys stay where they are.
  let touched = false;
  menu.addEventListener('pointerdown', (e) => (touched = !!(e.target as HTMLElement).closest('.tile')));
  menu.addEventListener('keydown', (e) => {
    touched = false;
    const t = e.target as HTMLInputElement,
      way = arrow(e.key);
    if (!way || !t.matches('.tile input, .places input')) return;
    e.preventDefault();
    const to = nearest([...menu.querySelectorAll<HTMLElement>(`[name=${t.name}]`)], t, ...way);
    to?.focus({ preventScroll: true });
    to?.click();
  });
  menu.addEventListener('click', (e) => {
    const at = e.target as HTMLElement,
      who = at.closest<HTMLElement>('.plate')?.id.slice(5) as Who | undefined;
    if (who) {
      sound.ui();
      if (both()) choose(who);
      return;
    }
    const id = at.closest<HTMLElement>('[data-chapter]')?.dataset.chapter;
    if (!id) return;
    cfg.chapter = { ...cfg.chapter, [cfg.me]: id };
    save();
    sound.ui();
    retell();
    $(`[data-chapter="${id}"]`).focus();
    wander(scene());
  });
  menu.addEventListener('change', (e) => {
    const t = e.target as HTMLInputElement;
    sound.unlock();
    sound.ui();
    const age = t.name.startsWith('age-') && (t.name.slice(4) as Who);
    if (!age && !(t.name in cfg)) return;
    const before = grown('me') + grown('foe');
    if (age) cfg.stage = { ...cfg.stage, [age]: Number(t.value) as Stage };
    else if (t.name === 'me' || t.name === 'foe') cfg[t.name] = t.value as CharId;
    else Object.assign(cfg, { [t.name]: t.name === 'level' ? Number(t.value) : t.value });
    save();
    if (choosing()) return;
    if (t.name === 'mode') {
      live.row = [0, 0];
      side = 'me';
      home();
      $(`#${t.id}`).focus({ preventScroll: true });
      if (grown('me') + grown('foe') !== before) void begin(true);
      else wander(scene());
    } else if (t.name === 'level') {
      retell();
      wander(scene());
    } else if (age || t.name === 'me' || t.name === 'foe') {
      repaint();
      if (age) $('#' + t.id).focus({ preventScroll: true });
      else {
        flare(t.closest('.tile')!);
        if (touched && both() && t.name === 'me') {
          choose('foe');
          $('#foe-' + cfg.foe).focus({ preventScroll: true });
        } else t.focus({ preventScroll: true });
      }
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
