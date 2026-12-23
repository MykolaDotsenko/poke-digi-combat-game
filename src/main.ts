import { Sound } from './audio/sound';
import { statue } from './render/rig';
import { View } from './render/view';
import { Ai, type Level } from './sim/ai';
import { BEASTS, each } from './cast';
import { onload } from './depot';
import { BOONS, gather, grade, offer, sum, wave, type Tally } from './journey';
import { ARENAS, PLACES, groundOf, type Place } from './lands';
import { CHARS } from './sim/chars';
import { hazard, type Ground } from './sim/hazard';
import { STRINGS, type Str } from './sim/strings';
import { CAST, type CharId, type Mods, type World } from './sim/types';
import { SUPER, BREAK, BURST, METER, SURGE_TICKS, GUARD_MAX } from './sim/constants';
import { createWorld, step } from './sim/world';
import { maxHp } from './sim/fighter';
import { rite } from './sim/scene';
import { DASH, D, GUARD, HEAVY, L, LIGHT, R, SPECIAL, SURGE, U } from './sim/types';
import { Coach, LESSONS } from './ui/coach';
import { DEX, ECHO, TALE, VOW, WHOLE } from './story';
import { chapterOf, chaptersOf, foeOf, mark, open, read, type Talk } from './tale';
import { talk } from './ui/talk';
import { DEFAULTS, Input, keyName, type Keys } from './ui/input';

const $ = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s)!;
const NAME = each((b) => b.name),
  COLOR = each((b) => b.color),
  TITLE = each((b) => b.title),
  WHOM = each((b) => b.whom);

const EMBLEM = each((b) => `<svg viewBox="0 0 48 48" aria-hidden="true">${b.emblem}</svg>`);
const KIND = ['Дитинча', 'Боєць', 'Нанотехнологічна', 'Божественна'];

type Mode = 'road' | 'waves' | 'cpu' | 'duo' | 'train';
const cfg = {
  me: 'zivra' as CharId,
  foe: 'kordrak' as CharId,
  mode: 'road' as Mode,
  place: 'temple' as Place | 'random',
  level: 1 as Level,
  music: true,
  sfx: true,
  shake: !matchMedia('(prefers-reduced-motion:reduce)').matches,
  keys: null as Keys | null,
  hazards: true,
  met: {} as Partial<Record<Ground, number>>,
  taught: false,
  fights: 0,
  record: 0,
  gfx: 'auto' as 'auto' | 'high' | 'low',
  slow: 0,
  done: [] as string[],
  chapter: {} as Partial<Record<CharId, string>>,
  trip: null as null | {
    kind: 'road' | 'waves';
    chapter?: string;
    at: number;
    picks: string[];
    hp?: number;
    falls?: number;
    me: CharId;
    level: Level;
  },
};
try {
  Object.assign(cfg, JSON.parse(localStorage.getItem('riftfang') ?? '{}'));
  // Older versions knew one road for each beast and kept a list of those who had walked it.
  const old = cfg as { crowned?: string[] };
  for (const c of old.crowned ?? []) if (!cfg.done.includes(`${c}/road`)) cfg.done.push(`${c}/road`);
  delete old.crowned;
} catch {
  /* storage may be blocked */
}
// What was saved may name a beast or an arena that this version does not have.
for (const k of ['me', 'foe'] as const) if (!CAST.includes(cfg[k])) cfg[k] = CAST[k === 'me' ? 0 : 1];
if (cfg.place !== 'random' && !PLACES.includes(cfg.place)) cfg.place = PLACES[0];
if (
  cfg.trip &&
  (!CAST.includes(cfg.trip.me) || (cfg.trip.kind === 'road' && !chapterOf(cfg.trip.me, cfg.trip.chapter).trials[cfg.trip.at]))
)
  cfg.trip = null;
const save = () => {
  try {
    localStorage.setItem('riftfang', JSON.stringify(cfg));
  } catch {
    /* fine without it */
  }
};

const game = $('#game'),
  menu = $('#menu'),
  hud = $('#hud'),
  touch = $('#touch'),
  call = $('#call'),
  cut = $('#cut'),
  flash = $('#flash');
const sound = new Sound(cfg.sfx, cfg.music),
  input = new Input(game),
  opt = { shake: cfg.shake, flash: cfg.shake, menu: true, dex: null as CharId | null, focus: 1 };
if (cfg.keys) input.keys = cfg.keys;
input.shake = cfg.shake;
const coach = new Coach(),
  tip = $('#coach');
let hint = 0;
const view = new View($<HTMLCanvasElement>('#view'), opt);
/** Automatic quality remembers what this device could manage. */
const QUALITY = { auto: 'Графіка: авто', high: 'Графіка: висока', low: 'Графіка: економна' };
const picture = () => view.quality(cfg.gfx === 'high' ? 0 : cfg.gfx === 'low' ? 3 : cfg.slow, cfg.gfx === 'auto');
view.onslow = (l) => {
  cfg.slow = l;
  save();
};
/** Behind the menu the chosen fighters simply stand ready. */
const idle = { think: () => 0 };
let world: World = createWorld(cfg.me, cfg.foe),
  ai: ({ think(w: World): number } | undefined)[] = [],
  screen: 'menu' | 'play' | 'pause' | 'over' = 'menu';
let acc = 0,
  seen = 0,
  clock = 0,
  lag = [1, 1],
  comboT = [0, 0],
  slowmo = 0,
  loading = true;

const again = (el: HTMLElement, cls: string) => {
  el.classList.remove('on', 'long');
  void el.offsetWidth;
  el.classList.add(...cls.split(' '));
};
const say = (t: string, long = false) => {
  call.textContent = t;
  again(call, long ? 'on long' : 'on');
};

/** Short praise on the side of the fighter who earned it. */
const note = (by: number, text: string, hot = false, row = false) => {
  const n = $(`.note.p${by + 1}`);
  n.textContent = text;
  n.classList.toggle('hot', hot);
  n.classList.toggle('row', row);
  again(n, 'on');
};
/** Name on the health bar; guardians of the road have their own. */
let guest = '';
function banner(by: number, text: string, sub = '') {
  cut.style.setProperty('--c', COLOR[world.f[by].char]);
  cut.classList.toggle('r', by === 1);
  const el = $('span', cut);
  el.textContent = text;
  if (sub) {
    const sm = document.createElement('small');
    sm.textContent = sub;
    el.append(sm);
  }
  again(cut, 'on');
}
let place: Place = 'temple';
/** The danger of an arena, if it has one and it is wanted. Lessons go undisturbed. */
const ground = (p: Place) => (cfg.hazards && cfg.mode !== 'train' ? groundOf(p) : undefined);
const perilLabel = () => (cfg.hazards ? 'Пастки: є' : 'Пастки: нема');
function togglePeril(e: Event) {
  cfg.hazards = !cfg.hazards;
  save();
  sound.ui();
  (e.target as HTMLElement).textContent = perilLabel();
  if (screen !== 'pause') return;
  const g = ground(place);
  if (g) world.hazard = hazard(g, world.tick + 1);
  else delete world.hazard;
  sign = 0;
  void view.warm(g);
}
/** What to do about it, said the first few times. */
const SIGN: Record<Ground, [string, string]> = {
  forge: ['Край зараз вибухне!', 'Відійди до середини або тримай блок'],
  rift: ['Краями пройде розряд!', 'Підстрибни або відійди до середини'],
  mere: ['Біля країв чистий лід', 'Лапи ковзають, а удари відкидають далі'],
};
let sign = 0;
const warn = (g: Ground, ticks: number) => {
  const n = cfg.met[g] ?? 0;
  if (n >= 3) return;
  cfg.met = { ...cfg.met, [g]: n + 1 };
  save();
  sign = ticks;
};
/** The chapter that is being played or is chosen in the menu. */
const chapter = () => {
  const c = chapterOf(cfg.me, trip?.chapter ?? cfg.chapter[cfg.me]);
  return open(cfg.me, c, cfg.done) ? c : chapterOf(cfg.me);
};
const last = () => trip?.kind === 'road' && trip.at === chapter().trials.length - 1;
const score = () =>
  sound.play(screen === 'play' && last() ? 'boss' : ARENAS[place].tune, screen !== 'play' && screen !== 'pause', ARENAS[place].echo);
async function travel(p: Place) {
  if (await view.go(p)) {
    place = p;
    score();
  }
}
const wander = (p: Place) => void travel(p).catch(lost);
/** Every wish to see somebody else gets a number: only the last one may change the picture. */
let turn = 0;
async function begin(demo: boolean, dex: CharId | null = null, meet = false): Promise<boolean> {
  const mine = ++turn,
    next = (!demo || meet) && trip ? plan() : null,
    a = dex ?? cfg.me,
    b = dex ?? next?.foe ?? cfg.foe,
    twins = !dex && a === b,
    echo = twins && (!demo || meet) && cfg.mode !== 'duo';
  const where = dex ? BEASTS[dex].home : (next?.place ?? scene()),
    seed = Math.floor(Math.random() * 1e9);
  let enter: () => void;
  try {
    [enter] = await Promise.all([view.fighters(a, b, { alt: twins, echo, dex: !!dex, full: !demo || meet }), travel(where)]);
  } catch (e) {
    if (mine === turn) lost(e);
    return false;
  }
  if (mine !== turn) return false;
  // From here to the end nothing waits, so the old picture gives way to the new one in a single step.
  opt.dex = dex;
  enter();
  guest = next?.name ?? (echo ? 'Відлуння' : '');
  tally = { ticks: 0, best: 0, parries: 0, dealt: 0, taken: 0 };
  world = createWorld(a, b, { ...next?.setup, ground: demo ? undefined : ground(where), seed });
  sign = 0;
  if (demo) {
    world.phase = 'fight';
    world.f[0].x = -1550;
    world.f[1].x = 1550;
  }
  if (dex) {
    world.f[0].x = -2050;
    world.f[1].x = 1000;
  }
  ai = demo
    ? [idle, idle]
    : [undefined, next || cfg.mode === 'cpu' ? new Ai(1, next?.level ?? cfg.level, seed) : cfg.mode === 'train' ? coach : undefined];
  coach.start(!demo && cfg.mode === 'train' && !cfg.taught);
  hint = 0;
  if (!demo && (next || cfg.mode === 'cpu') && cfg.fights < 3) {
    cfg.fights++;
    hint = 60 * 14;
    save();
  }
  input.solo = cfg.mode !== 'duo';
  input.clear();
  acc = 0;
  lag = [1, 1];
  world.f[0].prev = 1023; // the press that chose “fight” must not skip the entrance
  [a, b].forEach((c, i) => {
    $(`.side.p${i + 1} .name`).textContent = NAME[c];
    $(`.meter.p${i + 1}`).style.setProperty('--c', COLOR[c]);
  });
  // Nothing moves until every shader is ready, so that the fight opens without a stutter.
  loading = true;
  await view.warm(world.hazard?.ground);
  if (mine !== turn) return false;
  loading = false;
  if (demo) view.ahead();
  return true;
}
/** Starts the next fight, or stays in the menu if its files did not come. */
const fight = async () => {
  if (await begin(false)) show('play');
};
/** A slim line at the top while files are on their way; quick loads never show it. */
const line = $('#wait');
let late = 0;
onload((done, asked) => {
  line.style.setProperty('--k', String(done / asked));
  $('#load').style.setProperty('--k', String(done / asked));
  if (done < asked) late ||= window.setTimeout(() => line.classList.add('on'), 250);
  else {
    clearTimeout(late);
    late = 0;
    line.classList.remove('on');
  }
});
let sorry = 0;
function lost(e: unknown) {
  console.error(e);
  const t = $('#lost');
  t.classList.add('on');
  clearTimeout(sorry);
  sorry = window.setTimeout(() => t.classList.remove('on'), 6000);
}
function show(s: typeof screen) {
  screen = s;
  opt.menu = s === 'menu';
  menu.hidden = s === 'play';
  hud.hidden = s !== 'play';
  touch.hidden = s !== 'play' || !matchMedia('(pointer:coarse)').matches;
  if (s === 'play') game.dataset.playing = '1';
  else delete game.dataset.playing;
  sound.pause(s === 'pause');
  score();
  if (s !== 'play') {
    tip.hidden = true;
    for (const e of [call, cut]) e.classList.remove('on', 'long');
  }
}

const radio = (name: keyof typeof cfg, legend: string, o: [string, string][]) =>
  `<fieldset><legend>${legend}</legend>${o.map(([v, t]) => `<label><input type="radio" name="${name}" id="${name}-${v}" value="${v}" ${String(cfg[name]) === v ? 'checked' : ''}>${t}</label>`).join('')}</fieldset>`;

/** One tile per beast. A handful stand side by side; a crowd becomes a grid that scrolls inside its card. */
const crowd = CAST.length > 4;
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
function home() {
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
      trip = old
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
/** A random arena, never the one just seen. */
const elsewhere = () => {
  const o = PLACES.filter((p) => p !== place);
  return o[Math.floor(Math.random() * o.length)];
};
/** Where the menu and free fights take place: the road shows its next stop. */
const scene = (): Place =>
  cfg.mode === 'road'
    ? chapter().trials[saved()?.at ?? 0].place
    : cfg.mode === 'waves'
      ? wave(saved()?.at ?? 0, cfg.me, cfg.level).place
      : cfg.place === 'random'
        ? elsewhere()
        : cfg.place;
const steps = (at: number) =>
  `<ol class="road">${chapter()
    .trials.map(
      (x, i) =>
        `<li class="${i < at ? 'done' : i === at ? 'now' : ''}"${i === at ? ' aria-current="step"' : ''}><span class="sr">${x.title}</span></li>`,
    )
    .join('')}</ol>`;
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
/** An unfinished journey of this very beast and difficulty can be continued. */
const saved = () =>
  cfg.trip &&
  cfg.trip.kind === cfg.mode &&
  cfg.trip.me === cfg.me &&
  cfg.trip.level === cfg.level &&
  cfg.trip.at > 0 &&
  (cfg.mode !== 'road' || chapterOf(cfg.me, cfg.trip.chapter) === chapter())
    ? cfg.trip
    : null;
const goLabel = () =>
  saved() ? `Далі: ${cfg.mode === 'road' ? 'випробування' : 'хвиля'} ${saved()!.at + 1}` : cfg.mode === 'road' ? 'У дорогу!' : 'До бою!';
const soundLabel = () => (cfg.music && cfg.sfx ? 'Звук: увесь' : cfg.sfx ? 'Звук: без музики' : 'Звук: вимкнено');
function toggleSound(e: Event) {
  if (cfg.music && cfg.sfx) cfg.music = false;
  else if (cfg.sfx) cfg.sfx = false;
  else cfg.music = cfg.sfx = true;
  Object.assign(sound, { musicOn: cfg.music, sfxOn: cfg.sfx });
  sound.unlock();
  sound.apply();
  (e.target as HTMLElement).textContent = soundLabel();
  save();
}
let binding: ((e: KeyboardEvent) => void) | null = null;
const ACTIONS: [number, string][] = [
  [L, 'Вліво'],
  [R, 'Вправо'],
  [U, 'Стрибок'],
  [D, 'Присід'],
  [LIGHT, 'Удар'],
  [HEAVY, 'Сильний удар'],
  [SPECIAL, 'Стихія'],
  [GUARD, 'Блок'],
  [SURGE, 'Сплеск'],
  [DASH, 'Ривок'],
];
function help(back: () => void) {
  menu.className = 'panel full';
  const r = (a: string, b: string) => `<div><span>${a}</span><b>${b}</b></div>`,
    touchOnly = input.device === 'touch';
  menu.innerHTML = `<h2>Керування</h2>
  <p>${touchOnly ? 'Стик з’являється під лівим пальцем, де б він не торкнувся. Правим можна ковзати з кнопки на кнопку.' : 'Проти комп’ютера працюють обидві половини клавіатури одразу: наприклад, рух на WASD, удари на J K L. Стрибок ще й на пробілі. Геймпад теж працює, і в меню також.'}</p>
  <div class="keys"><h3>Найпростіше</h3>${r('Серія', 'Удар кілька разів')}${r('Блок', 'назад або Блок')}${r('Кидок того, хто в блоці', 'вперед + Удар')}${r('Встати швидше', 'будь-яка кнопка')}</div>
  ${touchOnly ? '' : `<div class="binds"><h3></h3><h3>Гравець 1</h3><h3>Гравець 2</h3>${ACTIONS.map(([b, t]) => `<span>${t}</span>${[0, 1].map((p) => `<button class="btn" data-p="${p}" data-k="${b}" aria-label="${t}, гравець ${p + 1}"></button>`).join('')}`).join('')}</div><button class="btn" id="reset">Повернути звичні клавіші</button>`}
  <div class="keys"><h3>Прийоми</h3>${r('Підкид, далі бий у повітрі', 'вперед + Сильний')}${r('Підсічка', 'вниз + Сильний')}${r('Снаряд', 'Стихія')}${r('Таран', 'вперед + Стихія')}${r('Удар угору / розлом', 'вниз + Стихія')}${r('Піке', 'Стихія в повітрі')}${r('Удар згори, пробиває присід', 'назад + Сильний')}${r('Крок крізь суперника / подих', 'назад + Стихія')}${r('Ковзання / удар плечем', 'Ривок, тоді Сильний')}${r('Ривок', 'двічі вбік або Ривок')}${r('Кидок будь-коли', 'Блок + Удар')}${r('Відбиття, повертає снаряд', 'Блок у мить удару')}${r('Зрив чужого комбо, 60% шкали', 'Сплеск, поки б’ють')}${r('Супер-удар, 50% шкали', 'вниз + Сплеск')}${r('Супер-удар із неба, 50% шкали', 'Сплеск у повітрі')}${r('Еволюція', 'Сплеск із повною шкалою')}${r('Фінал', 'Сплеск під час еволюції')}</div>
  ${[...new Set([cfg.me, cfg.foe])].map((c) => `<div class="keys rows"><h3>Серії: ${NAME[c]}</h3>${STRINGS[c].map((s) => `<div><span>${s.name}</span>${keysOf(s)}</div>`).join('')}</div>`).join('')}
  <p>Кнопки серії тисни підряд, не чекаючи на удар: звір запам’ятає їх і проведе сам. Після «${STRINGS[cfg.me][1].name}» суперник у повітрі: стрибай і бий далі.</p>
  ${[...new Set([cfg.me, cfg.foe])]
    .filter((c) => BEASTS[c].hint)
    .map((c) => `<p>${BEASTS[c].hint}</p>`)
    .join('')}
  <p>Низькі удари блокуй у присіді, стрибкові стоячи. Блок не вічний: смужка під здоров’ям тане, і порожній блок пробивають. Повна шкала внизу піднімає звіра до нанотехнологічної стадії на десять секунд. Набереш шкалу ще раз, поки вона триває, і Сплеск відкриє божественну.</p>
  <p>Три арени мають пастки біля країв. На Терасах край тріщить і вивергається: відійди або тримай блок. У Розломі краями біжить розряд: підстрибни або відійди. На Плесі біля країв слизько. Пастки однакові для обох, не добивають і вимикаються в меню.</p>
  <button class="btn go" id="back">Зрозуміло</button>`;
  const slots = [...menu.querySelectorAll<HTMLElement>('[data-k]')];
  const paint = () =>
    slots.forEach((b) => {
      const k = input.keys[Number(b.dataset.p)];
      b.classList.remove('wait');
      b.textContent = keyName(Object.keys(k).find((c) => k[c] === Number(b.dataset.k)) ?? '');
    });
  const stop = () => {
    if (binding) removeEventListener('keydown', binding, true);
    binding = null;
    paint();
  };
  paint();
  for (const b of slots)
    b.onclick = () => {
      stop();
      b.classList.add('wait');
      b.textContent = 'Натисни…';
      binding = (e) => {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (e.code && e.code !== 'Escape' && e.code !== 'KeyP') {
          input.bind(Number(b.dataset.p), Number(b.dataset.k), e.code);
          cfg.keys = input.keys;
          save();
          sound.ui();
        }
        setTimeout(stop);
      };
      addEventListener('keydown', binding, true);
    };
  if (slots.length)
    $('#reset').onclick = () => {
      stop();
      input.keys = structuredClone(DEFAULTS);
      cfg.keys = null;
      save();
      paint();
    };
  $('#back').onclick = () => {
    stop();
    back();
  };
  $('#back').focus({ preventScroll: true });
  menu.scrollTop = 0;
}
/** A gamepad walks the menus too: nearest control in the pressed direction, A to choose, B to go back. */
function padMenu() {
  const p = input.padPressed();
  if (!p) return;
  if (p & 1024) {
    if (screen === 'play') return pause();
    if (screen === 'pause') {
      input.clear();
      return show('play');
    }
  }
  if (screen === 'play') return;
  const all = [...menu.querySelectorAll<HTMLElement>('button,input')],
    now = all.includes(document.activeElement as HTMLElement) ? (document.activeElement as HTMLElement) : undefined;
  if (p & HEAVY) return void (menu.querySelector<HTMLElement>('#back') ?? menu.querySelector<HTMLElement>('#on'))?.click();
  if (!now) return void (menu.querySelector<HTMLElement>('.go') ?? all[0])?.focus();
  if (p & LIGHT) return now.click();
  const dx = p & R ? 1 : p & L ? -1 : 0,
    dy = p & D ? 1 : p & U ? -1 : 0;
  if (!dx && !dy) return;
  const mid = (e: HTMLElement) => {
      const q = (e.closest('label') ?? e).getBoundingClientRect();
      return [q.left + q.width / 2, q.top + q.height / 2];
    },
    [x, y] = mid(now);
  let best: HTMLElement | undefined,
    cost = 1e9;
  for (const e of all) {
    if (e === now) continue;
    const [ex, ey] = mid(e),
      along = (ex - x) * dx + (ey - y) * dy,
      off = Math.abs((ex - x) * dy) + Math.abs((ey - y) * dx);
    if (along > 4 && along + off * 2.2 < cost) {
      cost = along + off * 2.2;
      best = e;
    }
  }
  best?.focus();
}
function tale() {
  menu.className = 'panel full';
  menu.innerHTML = `<h2>Три уламки</h2>${TALE.map((t) => `<p>${t}</p>`).join('')}<button class="btn go" id="back">Назад</button>`;
  $('#back').onclick = home;
  $('#back').focus({ preventScroll: true });
  menu.scrollTop = 0;
}
function beasts(c: CharId) {
  menu.className = 'panel dex';
  menu.style.setProperty('--c', COLOR[c]);
  const d = DEX[c];
  menu.innerHTML = `<div class="row tabs"><div class="names">${CAST.map((k) => `<button class="btn" id="dex-${k}" aria-pressed="${k === c}">${crowd ? NAME[k] : `${NAME[k]}, ${TITLE[k].toLowerCase()}`}</button>`).join('')}</div><button class="btn" id="back">Назад</button></div>
  <div class="low"><ol class="line">${d.stages.map((s, i) => `<li><button type="button" data-i="${i}" aria-pressed="${i === opt.focus}"><small>${KIND[i]}</small><b>${s.name}</b><span>${s.when}</span></button></li>`).join('')}</ol><dl><div><dt>Де живе</dt><dd>${d.home}</dd></div><div><dt>Характер</dt><dd>${d.mind}</dd></div><div><dt>Звички</dt><dd>${d.habit}</dd></div></dl></div>`;
  for (const k of CAST)
    $(`#dex-${k}`).onclick = () => {
      sound.ui();
      beasts(k);
    };
  for (const b of menu.querySelectorAll<HTMLElement>('.line button'))
    b.onclick = () => {
      sound.ui();
      opt.focus = Number(b.dataset.i);
      for (const o of menu.querySelectorAll('.line button')) o.setAttribute('aria-pressed', String(o === b));
    };
  $('#back').onclick = () => void toHome();
  $(`#dex-${c}`).focus();
  $(`#dex-${c}`).scrollIntoView({ block: 'nearest', inline: 'center' });
  void begin(true, c);
}
function pause() {
  show('pause');
  menu.className = 'panel full';
  menu.innerHTML = `<h2>Пауза</h2><button class="btn go" id="on">Продовжити</button><div class="row"><button class="btn" id="how">Керування</button><button class="btn" id="snd">${soundLabel()}</button><button class="btn" id="shk">${cfg.shake ? 'Тряска: є' : 'Тряска: нема'}</button><button class="btn" id="gfx">${QUALITY[cfg.gfx]}</button>${groundOf(place) && cfg.mode !== 'train' ? `<button class="btn" id="haz">${perilLabel()}</button>` : ''}<button class="btn" id="re">Спочатку</button>${cfg.mode === 'train' ? '<button class="btn" id="teach">Уроки</button><button class="btn" id="rows">Серії</button>' : ''}<button class="btn" id="quit">До меню</button></div>`;
  $('#re').onclick = async () => {
    await fight();
  };
  if (cfg.mode === 'train')
    $('#rows').onclick = () => {
      cfg.taught = true;
      save();
      hint = 0;
      coach.start(false);
      input.clear();
      show('play');
    };
  if (cfg.mode === 'train')
    $('#teach').onclick = () => {
      cfg.taught = false;
      coach.start(true);
      input.clear();
      show('play');
    };
  $('#on').onclick = () => {
    input.clear();
    show('play');
  };
  $('#on').focus();
  $('#how').onclick = () => help(pause);
  $('#snd').onclick = toggleSound;
  const hz = menu.querySelector<HTMLElement>('#haz');
  if (hz) hz.onclick = togglePeril;
  $('#shk').onclick = (e) => {
    cfg.shake = opt.shake = opt.flash = input.shake = !cfg.shake;
    (e.target as HTMLElement).textContent = cfg.shake ? 'Тряска: є' : 'Тряска: нема';
    save();
  };
  $('#gfx').onclick = (e) => {
    cfg.gfx = cfg.gfx === 'auto' ? 'high' : cfg.gfx === 'high' ? 'low' : 'auto';
    if (cfg.gfx === 'auto') cfg.slow = 0;
    picture();
    save();
    (e.target as HTMLElement).textContent = QUALITY[cfg.gfx];
  };
  $('#quit').onclick = toHome;
}
async function toHome() {
  trip = null;
  sound.pause(false);
  home();
  await begin(true);
}

const MARK = { S: 'Бездоганно', A: 'Блискуче', B: 'Впевнено', C: 'На характері' };
function over() {
  const i = world.f[0].rounds >= world.f[1].rounds ? 0 : 1,
    f = world.f[i],
    alone = cfg.mode !== 'duo',
    g = grade(tally, world.f[0].rounds + world.f[1].rounds);
  const sheet = `<div class="sheet">${alone && !i ? `<b class="mark m${g}">${g}</b>` : ''}<dl><div><dt>Найдовша серія</dt><dd>${tally.best}</dd></div><div><dt>Відбито ударів</dt><dd>${tally.parries}</dd></div><div><dt>Завдано шкоди</dt><dd>${tally.dealt}</dd></div><div><dt>Час</dt><dd>${Math.floor(tally.ticks / 3600)}:${String(Math.floor(tally.ticks / 60) % 60).padStart(2, '0')}</dd></div></dl></div>`;
  show('over');
  menu.className = 'panel over';
  if (trip) {
    // What is said after a victory comes before the gifts; the last trial ends with a farewell.
    const r = trip.kind === 'road' && !i ? chapter().trials[trip.at] : undefined,
      words = [...(r?.after ?? []), ...(r && last() ? (chapter().farewell ?? []) : [])];
    return void hear(words, () => {
      menu.className = 'panel over';
      afterTrial(i === 0, g, sheet);
    });
  }
  menu.innerHTML = `<h1>${cfg.mode === 'cpu' ? (i ? 'Поразка' : 'Перемога!') : `Гравець ${i + 1} переміг`}</h1><p>${cfg.mode === 'cpu' && !i ? `${MARK[g]}. ` : ''}${NAME[f.char]} виграє матч ${world.f[0].rounds}:${world.f[1].rounds}.</p>${sheet}<button class="btn go" id="re">Реванш</button><button class="btn" id="quit">До меню</button>`;
  $('#re').onclick = async () => {
    sound.ui(true);
    await fight();
  };
  $('#re').focus();
  $('#quit').onclick = toHome;
}

// ---- the road and survival: a chain of fights with a gift after each victory ----
interface Trip {
  kind: 'road' | 'waves';
  /** which chapter of the story */ chapter?: string;
  at: number;
  picks: string[];
  hp?: number;
  /** defeats in the current trial: each one makes the Core burn a little hotter */ falls?: number;
}
let trip: Trip | null = null,
  tally: Tally = { ticks: 0, best: 0, parries: 0, dealt: 0, taken: 0 };
const store = () => {
  cfg.trip = trip ? { ...trip, me: cfg.me, level: cfg.level } : null;
  save();
};
/** What the next fight of the journey looks like. */
function plan() {
  const t = trip!,
    mine = gather(t.picks);
  if (t.kind === 'waves') {
    const v = wave(t.at, cfg.me, cfg.level);
    return {
      foe: v.foe,
      level: v.level,
      place: v.place,
      name: v.name,
      setup: { mods: [mine, sum({}, v.mods)] as [Mods, Mods], wins: 1, hp: t.hp },
    };
  }
  const r = chapter().trials[t.at],
    k = Math.min(5, t.falls ?? 0);
  mine.hp += k * 7;
  mine.power += k * 5;
  return {
    foe: foeOf(cfg.me, r),
    level: Math.max(0, Math.min(2, r.level + cfg.level - 1)) as Level,
    place: r.place,
    name: r.name,
    setup: { mods: [sum(mine, r.both), sum(sum({}, r.mods), r.both)] as [Mods, Mods], wins: r.wins },
  };
}
const gifts = (picks: string[]) => {
  const n = new Map<string, number>();
  for (const p of picks) n.set(p, (n.get(p) ?? 0) + 1);
  return n.size
    ? `<p class="gifts">${[...n].map(([id, k]) => `<span>${BOONS.find((b) => b.id === id)?.name ?? ''}${k > 1 ? ` ×${k}` : ''}</span>`).join('')}</p>`
    : '';
};
/** A talk on the ring: both sides stand there, the arena is already the one of the fight, and everything for it is being fetched. */
async function hear(lines: Talk | undefined, then: () => void) {
  if (!lines?.length || !trip) return then();
  const { foe, name } = plan(),
    mine = trip;
  show('over');
  menu.className = 'panel talk';
  menu.style.setProperty('--c', COLOR[cfg.me]);
  if (
    (await talk(
      menu,
      lines,
      { me: cfg.me, foe, guest: name ?? (foe === cfg.me ? 'Відлуння' : undefined), name: NAME, color: COLOR, emblem: EMBLEM },
      () => sound.ui(),
    )) &&
    trip === mine
  )
    then();
}
/** On the way to the next fight: first the talk, if there is one, then what is known about the trial. After a defeat nobody repeats himself. */
function onward() {
  const t = trip!;
  store();
  if (t.kind !== 'road') return briefing();
  void begin(true, null, true);
  if (t.falls) briefing();
  else void hear(chapter().trials[t.at].before, briefing);
}
function briefing() {
  const t = trip!;
  show('over');
  menu.className = 'panel full trial';
  if (t.kind === 'waves') wander(plan().place);
  if (t.kind === 'waves') {
    const v = wave(t.at, cfg.me, cfg.level);
    menu.innerHTML = `<p class="step">Виживання, рекорд ${cfg.record}</p><h2>Хвиля ${t.at + 1}</h2><p>${NAME[v.foe]}${v.mods.fixed ? `, ${KIND[v.mods.fixed + 1].toLowerCase()} форма` : ''}. Здоров’я переходить у наступну хвилю, перемога повертає третину.</p>${gifts(t.picks)}`;
  } else {
    const r = chapter().trials[t.at];
    menu.innerHTML = `${steps(t.at)}<h2>${r.title}</h2><p>${read(r.say, cfg.me)}</p>${r.rule ? `<p class="rule">${r.rule}</p>` : ''}${gifts(t.picks)}`;
  }
  menu.insertAdjacentHTML('beforeend', `<button class="btn go" id="on">До бою!</button><button class="btn" id="quit">До меню</button>`);
  $('#on').onclick = async () => {
    sound.unlock();
    sound.ui(true);
    await fight();
  };
  $('#on').focus();
  $('#quit').onclick = toHome;
}
function afterTrial(won: boolean, g: string, sheet: string) {
  const t = trip!,
    end = last(),
    told = chapter();
  if (!won && t.kind === 'waves') {
    const best = t.at > cfg.record;
    if (best) cfg.record = t.at;
    trip = null;
    store();
    menu.innerHTML = `<h1>${best ? 'Новий рекорд!' : 'Кінець'}</h1><p>Подолано хвиль: ${t.at}.${best ? '' : ` Рекорд: ${cfg.record}.`}</p>${sheet}<button class="btn go" id="re">Ще раз</button><button class="btn" id="quit">До меню</button>`;
    $('#re').onclick = () => {
      trip = { kind: 'waves', at: 0, picks: [] };
      briefing();
    };
  } else if (!won) {
    t.falls = (t.falls ?? 0) + 1;
    store();
    menu.innerHTML = `<h1>Ще не час</h1><p>${NAME[cfg.me]} підводиться, і Ядро гріє сильніше: тепер у тебе більше здоров’я та сили. Дари лишаються з тобою.</p>${sheet}<button class="btn go" id="re">Спробувати ще</button><button class="btn" id="quit">До меню</button>`;
    $('#re').onclick = async () => {
      sound.ui(true);
      await fight();
    };
  } else if (end) {
    trip = null;
    const key = mark(cfg.me, told),
      was = [...cfg.done];
    if (!cfg.done.includes(key)) cfg.done.push(key);
    store();
    const rest = CAST.filter((c) => BEASTS[c].splinter && !cfg.done.includes(`${c}/road`)),
      opened = chaptersOf(cfg.me).find((c) => open(cfg.me, c, cfg.done) && !open(cfg.me, c, was));
    const more =
      told !== chapterOf(cfg.me)
        ? ''
        : rest.length
          ? `Це лише частина правди. Пройди шлях за ${rest.map((c) => WHOM[c]).join(' і ')}, щоб дізнатися все.`
          : WHOLE;
    menu.innerHTML = `<h1>${told.name}</h1><p>${read(told.ending, cfg.me)}</p>${more ? `<p>${more}</p>` : ''}${opened ? `<p class="rule">Відкрито новий розділ: «${opened.name}»</p>` : ''}${sheet}<button class="btn go" id="re">До меню</button>`;
    $('#re').onclick = toHome;
  } else {
    const f = world.f[0];
    t.at++;
    t.falls = 0;
    if (t.kind === 'waves') {
      if (t.at > cfg.record) cfg.record = t.at;
      t.hp = Math.min(maxHp(f), f.hp + Math.trunc(maxHp(f) / 3));
    }
    store();
    const cards = offer(t.picks);
    menu.innerHTML = `<h1>Перемога!</h1><p>${MARK[g as keyof typeof MARK]}. Ядро дає один дар на вибір.</p>${sheet}<div class="cards">${cards.map((b) => `<button class="btn card" data-id="${b.id}"><b>${b.name}</b><span>${b.text}</span></button>`).join('')}</div>`;
    for (const b of menu.querySelectorAll<HTMLElement>('.card'))
      b.onclick = () => {
        sound.ui(true);
        t.picks.push(b.dataset.id!);
        if (t.hp && b.dataset.id === 'hide') t.hp += 120;
        onward();
      };
    menu.querySelector<HTMLElement>('.card')?.focus();
    return;
  }
  $('#re').focus();
  const q = menu.querySelector<HTMLElement>('#quit');
  if (q) q.onclick = toHome;
}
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
$('#skip').onclick = () => {
  const l = coach.lesson;
  coach.skip();
  if (l && !coach.lesson) finishLessons();
};
addEventListener('keydown', (e) => {
  if (binding) return;
  if (e.code === 'Escape' || e.code === 'KeyP') {
    if (screen === 'play') pause();
    else if (screen === 'pause') {
      input.clear();
      show('play');
    }
  }
});
$('#pause').onclick = pause;
document.addEventListener('visibilitychange', () => {
  if (document.hidden && screen === 'play') pause();
});
addEventListener('resize', () => view.resize());

function react() {
  // The bestiary holds the right-hand figures in their evolved stages.
  if (screen === 'menu' && opt.dex) {
    world.f[1].surge = 300;
    world.f[1].form = 1;
    world.f[1].facing = 1;
  }
  view.events(world);
  if (screen !== 'play') return;
  if (world.phase === 'fight') tally.ticks++;
  sound.events(world);
  if (rite(world) === BREAK) {
    const by = world.freezeBy,
      f = world.f[by];
    banner(by, DEX[f.char].stages[3].name, `${KIND[3]} стадія`);
    if (opt.flash) flash.animate([{ opacity: 0.6 }, { opacity: 0 }], 420);
    if (cfg.mode !== 'duo' && !by) input.buzz(120, 1);
  }
  for (const e of world.events) {
    if (e.type === 'round')
      say(
        world.wins > 1 && world.f.every((f) => f.rounds === world.wins - 1)
          ? 'Вирішальний раунд'
          : world.wins > 1
            ? `Раунд ${world.round}`
            : trip?.kind === 'waves'
              ? `Хвиля ${trip.at + 1}`
              : 'До бою',
        true,
      );
    else if (e.type === 'fight') {
      say('Бій!');
      if (world.hazard?.ground === 'mere') warn('mere', 260);
    } else if (e.type === 'omen') warn(e.ground, 100);
    else if (e.type === 'scald') {
      if (e.on) {
        /* the foe's trouble */
      } else {
        tally.taken += e.damage;
        if (cfg.mode !== 'duo') input.buzz(e.blocked ? 25 : 60, e.blocked ? 0.4 : 0.9);
      }
      if (!e.blocked) {
        comboT[e.on] = 55;
        note(1 - e.on, e.ground === 'forge' ? 'У лаву' : 'Під розряд', true);
      }
    } else if (e.type === 'ko') {
      say(world.winner < 0 ? 'Нічия!' : 'Нокаут!', true);
      slowmo = world.f.some((f) => f.rounds >= world.wins) ? 1.9 : 0.9;
      if (opt.flash) flash.animate([{ opacity: 0.75 }, { opacity: 0 }], 260);
    } else if (e.type === 'timeup') say('Час!', true);
    else if (e.type === 'super') {
      banner(e.by, BEASTS[world.f[e.by].char].great[e.move as 'super' | 'comet']);
      if (cfg.mode !== 'duo' && !e.by) input.buzz(70, 0.8);
    } else if (e.type === 'finale') {
      const c = world.f[e.by].char;
      banner(e.by, BEASTS[c].last);
    } else if (e.type === 'beat') {
      if (e.id === 'crash') {
        if (opt.flash) flash.animate([{ opacity: 0.5 }, { opacity: 0 }], 300);
        if (cfg.mode !== 'duo') input.buzz(130, 1);
      }
    } else if (e.type === 'surge' && world.f[e.by].form === 2) {
      /* named when the new body breaks out, see below */
    } else if (e.type === 'surge') {
      const f = world.f[e.by],
        n = f.form + 1;
      banner(e.by, DEX[f.char].stages[n].name, `${KIND[n]} стадія`);
    } else if (e.type === 'roar') {
      const c = world.f[e.by].char;
      banner(e.by, (e.by && guest) || NAME[c], world.f[0].char === world.f[1].char && e.by ? ECHO : VOW[c]);
    } else if (e.type === 'matchEnd') over();
    else if (e.type === 'hit') {
      comboT[1 - e.by] = 55;
      if (e.by) tally.taken += e.damage;
      else {
        tally.dealt += e.damage;
        tally.best = Math.max(tally.best, world.f[1].combo);
      }
      if (cfg.mode === 'duo') {
        /* one phone, two players: no trembling */
      } else if (e.by) input.buzz(e.heavy ? 45 : 25, e.heavy ? 0.9 : 0.5);
      else if (e.heavy) input.buzz(14, 0.35);
      if (e.counter) note(e.by, 'Контрудар', true);
    } else if (e.type === 'parry') {
      note(e.by, 'Відбито');
      if (!e.by) tally.parries++;
    } else if (e.type === 'breath') note(e.by, 'Другий подих', true);
    else if (e.type === 'break') note(e.by, 'Блок пробито', true);
    else if (e.type === 'string') {
      note(e.by, STRINGS[world.f[e.by].char][e.n].name, true, true);
      if (cfg.mode !== 'duo') input.buzz(e.by ? 60 : 90, 1);
    } else if (e.type === 'burst') note(e.by, 'Зрив');
    else if (e.type === 'wall') note(1 - e.by, 'Об край', true);
  }
}
/** Endless clock, refilled health and, for newcomers, the lessons. */
function train() {
  if (screen === 'play' && cfg.mode === 'train' && world.phase === 'fight') {
    world.clock = 3599;
    if (!coach.lesson) world.f[0].meter = METER;
    else if (coach.tick(world)) {
      sound.ui(true);
      again(tip, 'ok');
      setTimeout(() => tip.classList.remove('ok'), 950);
      if (coach.i === LESSONS.length - 1) finishLessons();
    }
    for (const f of world.f) if (f.state === 'idle' && f.t > 40) f.hp = CHARS[f.char].hp;
    if (coach.drill(world)) {
      sound.ui(true);
      again(tip, 'ok');
      setTimeout(() => tip.classList.remove('ok'), 1100);
      if (coach.s === STRINGS[world.f[0].char].length - 1) hint = 60 * 7;
    }
    if (world.f[1].hp < 90 && !world.f[1].combo) world.f[1].hp = CHARS[world.f[1].char].hp;
  }
}
function tick() {
  const a = ai[0] ? ai[0].think(world) : input.read(0),
    b = ai[1] ? ai[1].think(world) : cfg.mode === 'duo' ? input.read(1) : 0;
  step(world, a, b);
  train();
  if (screen === 'menu') world.clock = 3600;
  react();
}
const hits = (n: number) => (n % 10 > 1 && n % 10 < 5 && (n < 10 || n > 20) ? 'удари' : n % 10 === 1 && n !== 11 ? 'удар' : 'ударів');
function finishLessons() {
  cfg.taught = true;
  hint = 60 * 6;
  save();
}
/** A string as a row of buttons, the way the player reaches them right now. */
const keysOf = (s: Str, lit = 0) =>
  `<i class="dial">${s.keys
    .map((k, i) => {
      const b = k.endsWith('L') ? LIGHT : HEAVY,
        t = `${k[0] === 'd' ? input.name(D) + '+' : ''}${input.name(b)}`;
      return `<kbd class="${b === LIGHT ? 'l' : 'h'}${i < lit ? ' on' : ''}"></kbd>`.replace(
        '></',
        `>${t.replace(/[<&]/g, (c) => (c === '<' ? '&lt;' : '&amp;'))}</`,
      );
    })
    .join('')}</i>`;
/** The line under the clock: the current lesson, or a reminder of the buttons in the first fights. */
function drawTip() {
  const l = cfg.mode === 'train' ? coach.lesson : undefined,
    n = (b: number) => input.name(b),
    row = cfg.mode === 'train' && world.phase === 'fight' && (coach.resting || !hint) ? coach.string(world) : undefined;
  let head = '',
    text = '';
  if (l && world.phase === 'fight') {
    head = coach.resting ? 'Є!' : `${coach.i + 1}/${LESSONS.length}. ${l.task}${coach.progress()}`;
    text = coach.resting ? l.task : l.how(n);
  } else if (sign > 0 && world.hazard && world.phase === 'fight') {
    sign--;
    [head, text] = SIGN[world.hazard.ground];
  } else if (hint > 0 && world.phase !== 'end') {
    if (world.phase === 'fight') hint--;
    if (cfg.mode === 'train') {
      head = 'Готово!';
      text = coach.string(world)
        ? 'Тепер серії: тисни кнопки підряд, не чекаючи на удар.'
        : 'Усі серії вивчено. Уроки й серії можна повторити з паузи.';
    } else if (world.phase === 'fight') {
      head = `Тисни ${n(LIGHT)} кілька разів: вийде серія`;
      text =
        input.device === 'touch'
          ? 'Сила б’є важче, Стихія пускає снаряд, стик назад блокує'
          : `${n(HEAVY)} б’є важче, ${n(SPECIAL)} пускає снаряд, рух назад або ${n(GUARD)} блокує`;
    }
  }
  if (row) {
    head = coach.resting ? `Є! ${row.name}` : `Серія ${coach.s + 1}/${STRINGS[world.f[0].char].length}. ${row.name}`;
    text = keysOf(row, coach.done);
  }
  tip.hidden = !head;
  if (!head) return;
  tip.classList.toggle('hint', !l && !row);
  const [b, s] = [$('b', tip), $('span', tip)];
  if (row) {
    if (b.textContent !== head) b.textContent = head;
    if (s.dataset.row !== text) {
      s.dataset.row = text;
      s.innerHTML = text;
    }
    return;
  }
  delete s.dataset.row;
  if (b.textContent !== head) b.textContent = head;
  if (s.textContent !== text) s.textContent = text;
}
function drawHud(dt: number) {
  if (screen === 'play') drawTip();
  $('#pad [data-b=surge]').classList.toggle(
    'ready',
    world.f[0].meter >= SUPER || world.f[0].surge > 0 || (world.f[0].combo > 1 && world.f[0].meter >= BURST),
  );
  world.f.forEach((f, i) => {
    const p = `p${i + 1}`,
      v = f.hp / maxHp(f),
      box = $(`.side.${p} .hp`);
    const nm = (i && guest) || DEX[f.char].stages[f.form + 1].name,
      ne = $(`.side.${p} .name`);
    if (ne.textContent !== nm) ne.textContent = nm;
    if (!f.combo) lag[i] += (v - lag[i]) * Math.min(1, dt * 5);
    lag[i] = Math.max(v, lag[i]);
    $('.now', box).style.transform = `scaleX(${v})`;
    $('.lag', box).style.transform = `scaleX(${lag[i]})`;
    box.classList.toggle('low', v < 0.28);
    const ice = $(`.side.${p} .rime`),
      layers = f.rime;
    ice.classList.toggle('on', layers > 0);
    ice.classList.toggle('full', layers > 2);
    if (ice.dataset.n !== String(layers)) ice.dataset.n = String(layers);
    const g = $(`.side.${p} .grd`);
    g.classList.toggle('on', f.guard < GUARD_MAX);
    g.classList.toggle('weak', f.guard < 40);
    $('i', g).style.transform = `scaleX(${f.guard / GUARD_MAX})`;
    const pips = $(`.side.${p} .pips`),
      html = Array.from({ length: world.wins }, (_, k) => `<i class="${k < f.rounds ? 'on' : ''}"></i>`).join('');
    if (pips.innerHTML !== html) pips.innerHTML = html;
    const m = $(`.meter.${p}`),
      full = (f.form > 0 && !f.mods.fixed) || f.meter >= METER;
    m.classList.toggle('full', full);
    m.classList.toggle('divine', f.form === 2);
    m.classList.toggle('half', !full && f.meter >= SUPER);
    $('i', m).style.transform = `scaleX(${f.form === 2 && !f.mods.fixed ? 1 : f.meter / METER})`;
    $('u', m).style.transform = `scaleX(${f.mods.fixed ? 0 : Math.min(1, f.surge / ((SURGE_TICKS * f.mods.form) / 100))})`;
    const lbl = f.mods.fixed
      ? f.meter >= METER
        ? 'Фінал готовий'
        : f.meter >= SUPER
          ? 'Супер-удар'
          : ''
      : f.state === 'attack' && f.move === 'finale'
        ? ''
        : f.form === 2
          ? innerWidth < 620
            ? 'Фінал готовий'
            : 'Божественний фінал готовий'
          : f.meter >= METER
            ? f.form && innerWidth >= 620
              ? 'Божественна форма готова'
              : 'Еволюція готова'
            : f.form
              ? 'Фінал готовий'
              : f.meter >= SUPER
                ? 'Супер-удар'
                : '';
    const who = !lbl || (i && cfg.mode !== 'duo') ? lbl : `${lbl}: ${input.name(SURGE, i)}`;
    if ($('b', m).textContent !== who) $('b', m).textContent = who;
    const c = $(`.combo.p${2 - i}`);
    comboT[i] -= dt * 60;
    if (f.combo > 1) {
      const t = `${f.combo} ${hits(f.combo)}<small>${f.comboDamage} шкоди</small>`;
      if (c.dataset.n !== t) {
        c.dataset.n = t;
        c.innerHTML = t;
        again(c, 'on');
      }
    } else if (comboT[i] < 0) {
      c.classList.remove('on');
    }
    if (!f.combo) c.dataset.n = '';
  });
  const s = cfg.mode === 'train' ? '∞' : String(Math.max(0, Math.ceil(world.clock / 60)));
  if ($('#clock').textContent !== s) $('#clock').textContent = s;
  sound.intense = world.f.some((f) => f.surge > 0 || f.hp < maxHp(f) * 0.28);
}
function frame(now: number) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - seen) / 1000 || 0);
  seen = now;
  if (loading || manual) return;
  padMenu();
  let n = 0;
  if (screen !== 'pause') {
    slowmo = Math.max(0, slowmo - dt);
    clock += dt;
    acc += dt * 60 * (slowmo > 0 ? 0.3 : 1);
    while (acc >= 1 && n < 4) {
      acc--;
      n++;
      tick();
      if (loading) return;
    }
    if (n === 4) acc = 0;
  }
  view.frame(world, n, screen === 'pause' ? 0 : dt, clock);
  if (screen !== 'menu') drawHud(dt);
}
/** Hooks for the automated browser check: `run` plays exact inputs tick by tick, `draw` paints the result. */
let manual = location.hash === '#manual';
const run = (seq: [number, number, number?][], until?: (w: World) => boolean) => {
  manual = true;
  for (const [a, n, b = 0] of seq)
    for (let i = 0; i < n; i++) {
      step(world, a, ai[1] ? ai[1].think(world) : b);
      train();
      react();
      clock += 1 / 60;
      view.frame(world, 1, 1 / 60, clock, false);
      drawHud(1 / 60);
      if (until?.(world)) return true;
    }
  return !until;
};
Object.assign(window, {
  riftfang: {
    view,
    statue,
    run,
    draw: () => view.frame(world, 0, 0, clock),
    moves: (i: number) => CHARS[world.f[i].char].moves,
    auto: () => {
      manual = false;
    },
    get world() {
      return world;
    },
    set: (fn: (w: World) => void) => fn(world),
    get screen() {
      return screen;
    },
  },
});

/** The first picture. Without the network the loading screen stays and offers to try again. */
async function start() {
  const p = $('#load p'),
    again = $('#again');
  again.hidden = true;
  p.textContent = 'Готую арену…';
  try {
    await view.ready;
    picture();
    if (!(await begin(true))) {
      $('#lost').classList.remove('on');
      p.textContent = 'Не вдалося завантажити гру. Перевір з’єднання.';
      again.hidden = false;
      again.focus();
      return;
    }
    home();
    await new Promise((r) => requestAnimationFrame(() => setTimeout(r)));
    // the first picture compiles every shader, so it is drawn while the loading screen is still up
    view.frame(world, 0, 0, 0);
    requestAnimationFrame(frame);
    $('#load').classList.add('off');
  } catch (e) {
    console.error(e);
    p.textContent = 'Не вдалося запустити 3D-графіку. Відкрий гру в свіжому Chrome, Edge, Firefox або Safari.';
  }
}
$('#again').onclick = () => void start();
void start();
