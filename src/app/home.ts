import { cfg, save, type Mode } from './settings';
import { COLOR, EMBLEM, NAME, TITLE } from './words';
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
import { chaptersOf, open } from '../tale';

/** The main menu. */

const radio = (name: keyof typeof cfg, legend: string, o: [string, string][]) =>
  `<fieldset><legend>${legend}</legend>${o.map(([v, t]) => `<label><input type="radio" name="${name}" id="${name}-${v}" value="${v}" ${String(cfg[name]) === v ? 'checked' : ''}>${t}</label>`).join('')}</fieldset>`;
const fighterCard = (
  side: 'me' | 'foe',
  legend: string,
) => `<div class="${side === 'me' ? 'a ' : ''}sel" style="--c:${COLOR[cfg[side]]}">${crowd ? `<div class="who"><b>${NAME[cfg[side]]}</b><span>${TITLE[cfg[side]]}</span></div>` : ''}<fieldset class="roster${crowd ? ' crowd' : ''}"><legend>${legend}</legend>${CAST.map(
  (c) =>
    `<label class="tile" style="--c:${COLOR[c]}"><input type="radio" name="${side}" id="${side}-${c}" value="${c}" ${cfg[side] === c ? 'checked' : ''}>${EMBLEM[c]}<span>${NAME[c]}</span>${side === 'me' && cfg.done.includes(`${c}/road`) ? '<small>шлях пройдено</small>' : ''}</label>`,
).join('')}</fieldset>
  <div class="stats">${['Швидкість', 'Сила', 'Міцність'].map((n, i) => `<span>${n}</span><u><i style="width:${BEASTS[cfg[side]].stats[i] * 10}%"></i></u>`).join('')}</div></div>`;
/** Keeps the chosen ones in sight when the lists are long. */
const reveal = () => {
  for (const e of menu.querySelectorAll<HTMLElement>('.crowd input:checked')) {
    const t = e.closest('label')!,
      box = t.parentElement!;
    box.scrollTop += t.getBoundingClientRect().top - box.getBoundingClientRect().top - (box.clientHeight - t.offsetHeight) / 2;
  }
};
export function home() {
  show('menu');
  menu.className = 'panel';
  menu.innerHTML = `<h1>Ікла Розлому</h1><div class="deck">${fighterCard('me', 'Твій боєць')}<div class="mid">
  ${radio('mode', 'Режим', [
    ['road', 'Шлях'],
    ['waves', 'Виживання'],
    ['cpu', 'Бій'],
    ['duo', 'Удвох'],
    ['train', 'Тренування'],
  ])}${radio('level', 'Складність', [
    ['0', 'Легка'],
    ['1', 'Середня'],
    ['2', 'Важка'],
  ])}
  <button class="btn go" id="go">${goLabel()}</button><div class="row"><button class="btn" id="dex">Звірі</button><button class="btn" id="tale">Історія</button><button class="btn" id="how">Керування</button><button class="btn" id="snd">${soundLabel()}</button><button class="btn" id="haz">${perilLabel()}</button></div></div><div class="b"><div class="versus">${fighterCard('foe', 'Суперник')}</div><div class="about" id="about">${about()}</div>${radio('place', 'Арена', [...PLACES.map((p): [string, string] => [p, ARENAS[p].name]), ['random', 'Будь-яка']])}</div></div>`;
  if (PLACES.length > 8) $('#place-random').closest('fieldset')!.classList.add('crowd');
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
  menu.addEventListener('click', (e) => {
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
    }
    if (t.name === 'mode' || t.name === 'place') wander(scene());
    if (t.name === 'me' || t.name === 'foe') {
      home();
      $('#' + t.id).focus();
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
